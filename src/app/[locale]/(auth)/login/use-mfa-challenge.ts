"use client";

import { useDictionary } from "next-intlayer";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import dictionary from "./page.content";

type Method = "totp" | "otp";
export type MfaState = {
  methods: Method[];
  method: Method | "recovery";
  startedAt: number;
  resendAt: number;
  emailSent: boolean;
};

const storageKey = "stolos-mfa";

export function createMfaState(methods: Method[]): MfaState {
  return { methods, method: methods.includes("totp") ? "totp" : "otp", startedAt: Date.now(), resendAt: 0, emailSent: false };
}

export function saveMfaState(state: MfaState | null) {
  if (state) sessionStorage.setItem(storageKey, JSON.stringify(state));
  else sessionStorage.removeItem(storageKey);
}

export function readMfaState(): MfaState | null {
  const saved = sessionStorage.getItem(storageKey);
  if (!saved) return null;
  try {
    const state: unknown = JSON.parse(saved);
    if (typeof state === "object" && state !== null &&
      "methods" in state && Array.isArray(state.methods) &&
      state.methods.length > 0 && state.methods.every((method: unknown) => method === "totp" || method === "otp") &&
      "method" in state && (state.method === "totp" || state.method === "otp" || state.method === "recovery") &&
      (state.method === "recovery" || state.methods.includes(state.method)) &&
      "startedAt" in state && typeof state.startedAt === "number" &&
      "resendAt" in state && typeof state.resendAt === "number" &&
      "emailSent" in state && typeof state.emailSent === "boolean") {
      return {
        methods: state.methods,
        method: state.method,
        startedAt: state.startedAt,
        resendAt: state.resendAt,
        emailSent: state.emailSent,
      };
    }
    console.error("Invalid saved MFA state");
  } catch (error) {
    console.error("Unable to read saved MFA state", error);
  }
  saveMfaState(null);
  return null;
}

export function useMfaChallenge({ locale, state, onChange, onExit }: {
  locale: "fr" | "en";
  state: MfaState;
  onChange: (state: MfaState) => void;
  onExit: (expired: boolean) => void;
}) {
  const content = useDictionary(dictionary, locale);
  const router = useRouter();
  const [digits, setDigits] = useState(Array<string>(6).fill(""));
  const [recoveryCode, setRecoveryCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const requestInFlight = useRef(false);
  const autoSendStarted = useRef(false);
  const resendSeconds = Math.max(0, Math.ceil((state.resendAt - now) / 1000));

  function update(next: MfaState) {
    saveMfaState(next);
    onChange(next);
  }

  function changeMethod(method: MfaState["method"]) {
    setDigits(Array<string>(6).fill(""));
    setError("");
    update({ ...state, method });
  }

  async function sendEmail() {
    if (requestInFlight.current || Date.now() < state.resendAt) return;
    if (Date.now() - state.startedAt >= 600_000) {
      onExit(true);
      return;
    }
    requestInFlight.current = true;
    setBusy(true);
    setError("");
    let retryAfter: string | null = null;
    try {
      const result = await authClient.twoFactor.sendOtp({
        fetchOptions: { onResponse: ({ response }: { response: Response }) => {
          retryAfter = response.headers.get("X-Retry-After");
        } },
      });
      if (result.error) {
        if (result.error.code === "INVALID_TWO_FACTOR_COOKIE") {
          onExit(true);
        } else if (result.error.status === 429) {
          const seconds = retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : 30;
          update({ ...state, method: "otp", resendAt: Date.now() + seconds * 1000 });
          setNow(Date.now());
          setError(retryAfter ? content.rateLimited.value.replace("{seconds}", retryAfter) : content.rateLimitedGeneric.value);
        } else {
          setError(content.genericError.value);
        }
        return;
      }
      update({ ...state, method: "otp", emailSent: true, resendAt: Date.now() + 30_000 });
      setNow(Date.now());
      setDigits(Array<string>(6).fill(""));
    } catch (error) {
      console.error("Unable to send MFA email", error);
      setError(content.genericError.value);
    } finally {
      requestInFlight.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (now - state.startedAt >= 600_000) onExit(true);
  }, [now, state.startedAt, onExit]);

  useEffect(() => {
    if (state.method === "otp" && !state.emailSent && !autoSendStarted.current) {
      autoSendStarted.current = true;
      void sendEmail();
    }
    // The automatic send is only for the initial email-only challenge.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function verify(code: string) {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setBusy(true);
    setError("");
    let retryAfter: string | null = null;
    const fetchOptions = { onResponse: ({ response }: { response: Response }) => {
      retryAfter = response.headers.get("X-Retry-After");
    } };
    try {
      const result = state.method === "recovery"
        ? await authClient.twoFactor.verifyBackupCode({ code }, fetchOptions)
        : state.method === "otp"
          ? await authClient.twoFactor.verifyOtp({ code }, fetchOptions)
          : await authClient.twoFactor.verifyTotp({ code }, fetchOptions);
      if (result.error) {
        if (result.error.code === "INVALID_TWO_FACTOR_COOKIE") onExit(true);
        else if (result.error.status === 429) setError(retryAfter && /^\d+$/.test(retryAfter) ? content.rateLimited.value.replace("{seconds}", retryAfter) : content.rateLimitedGeneric.value);
        else if (result.error.code === "INVALID_CODE" || result.error.code === "INVALID_BACKUP_CODE" || result.error.code === "OTP_HAS_EXPIRED") {
          setError(content.mfaInvalid.value);
          if (state.method !== "recovery") setDigits(Array<string>(6).fill(""));
        }
        else setError(content.genericError.value);
        return;
      }
      onExit(false);
      router.push(`/${locale}/connected`);
      router.refresh();
    } catch (error) {
      console.error("Unable to verify MFA code", error);
      setError(content.genericError.value);
    } finally {
      requestInFlight.current = false;
      setBusy(false);
    }
  }

  function enterDigits(index: number, value: string) {
    const incoming = value.replace(/\D/g, "");
    if (!incoming) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }
    const start = incoming.length >= 6 ? 0 : index;
    const next = [...digits];
    for (let i = 0; i < incoming.length && start + i < 6; i++) next[start + i] = incoming[i];
    setDigits(next);
    setError("");
    const focusIndex = Math.min(start + incoming.length, 5);
    inputs.current[focusIndex]?.focus();
    if (next.every(Boolean)) void verify(next.join(""));
  }

  function selectEmail() {
    if (state.emailSent && Date.now() < state.resendAt) changeMethod("otp");
    else void sendEmail();
  }

  return {
    busy, changeMethod, digits, enterDigits, error, inputs, recoveryCode,
    resendSeconds, selectEmail, sendEmail, setRecoveryCode, verify,
  };
}
