"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useDictionary } from "next-intlayer";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import dictionary from "./page.content";
import { clearResetConfirmation, getResetRequestSnapshot, readResetRequest, saveResetRequest, subscribeToResetRequest } from "./password-reset-storage";

const subscribe = () => () => {};
const serverSnapshot = () => null;

export function ForgotPasswordForm({ locale }: { locale: "fr" | "en" }) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return ready ? <ForgotPasswordContent locale={locale} /> : null;
}

function ForgotPasswordContent({ locale }: { locale: "fr" | "en" }) {
  const content = useDictionary(dictionary, locale);
  const savedRequest = useSyncExternalStore(subscribeToResetRequest, getResetRequestSnapshot, serverSnapshot);
  const request = readResetRequest(savedRequest);
  const resendAt = request?.resendAt ?? 0;
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const seconds = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const schema = z.object({ email: z.string().trim().email({ error: () => content.invalidEmail.value }) });
  const { register, handleSubmit, reset, formState: { errors } } = useForm<{ email: string }>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
    shouldUnregister: true,
  });

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  async function send(email: string) {
    if (inFlight.current || Date.now() < resendAt) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    let retryAfter: string | null = null;
    try {
      const result = await authClient.requestPasswordReset(
        { email, redirectTo: `/${locale}/reset-password` },
        { onResponse: ({ response }: { response: Response }) => {
          retryAfter = response.headers.get("X-Retry-After");
        } },
      );
      if (result.error) {
        if (result.error.status === 429) {
          const delay = retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : 30;
          const nextResendAt = Date.now() + delay * 1000;
          setNow(Date.now());
          const next = { email, resendAt: nextResendAt, sent: request?.sent ?? false };
          saveResetRequest(next);
          setError(retryAfter && /^\d+$/.test(retryAfter) ? content.rateLimited.value.replace("{seconds}", retryAfter) : content.rateLimitedGeneric.value);
        } else {
          setError(content.genericError.value);
        }
        return;
      }
      const next = { email, resendAt: Date.now() + 30_000, sent: true };
      saveResetRequest(next);
      setNow(Date.now());
    } catch (error) {
      console.error("Unable to request password reset", error);
      setError(content.genericError.value);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function returnToLogin() {
    clearResetConfirmation();
    reset({ email: "" });
    setError("");
  }

  return (
    <AuthCard title={request?.sent ? content.sentTitle : content.forgotTitle} subtitle={request?.sent ? content.sentHelp : content.forgotHelp} variant="mfa">
      {request?.sent ? (
        <div className="flex flex-col items-center gap-6">
          <Button type="button" variant="ghostDark" disabled={seconds > 0} isLoading={busy} onClick={() => void send(request.email)}>
            {seconds > 0 ? content.resendWait.value.replace("{seconds}", String(seconds)) : content.resend}
          </Button>
          {error && <p role="alert" className="text-sx text-danger">{error}</p>}
          <Link href={`/${locale}/login`} onClick={returnToLogin} className="text-sx text-primary-200 hover:text-white">{content.back}</Link>
        </div>
      ) : (
        <form className="flex flex-col gap-4" noValidate onSubmit={(event) => void handleSubmit(({ email }) => send(email))(event)}>
          <div>
            <label htmlFor="reset-email" className="sr-only">{content.email}</label>
            <Input {...register("email")} id="reset-email" type="email" autoComplete="email" placeholder={content.email.value}
              aria-invalid={!!errors.email} aria-describedby={errors.email ? "reset-email-error" : undefined}
              className="h-[49px] rounded-[8px] border-[1.4px] border-white/40 bg-white/5 px-4 focus-within:border-white/60"
              inputClassName="h-full text-s text-white placeholder:text-white/60" />
            {errors.email && <p id="reset-email-error" role="alert" className="mt-2 text-sx text-danger">{errors.email.message}</p>}
          </div>
          {error && <p role="alert" className="text-sx text-danger">{error}</p>}
          <Button type="submit" variant="primary" alignment="center" isLoading={busy} disabled={seconds > 0} className="mt-4 h-[50px] w-full text-s">
            {seconds > 0 ? content.resendWait.value.replace("{seconds}", String(seconds)) : content.send}
          </Button>
          <Link href={`/${locale}/login`} onClick={returnToLogin} className="mt-2 text-center text-sx text-primary-200 hover:text-white">{content.back}</Link>
        </form>
      )}
    </AuthCard>
  );
}
