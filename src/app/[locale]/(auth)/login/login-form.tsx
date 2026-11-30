"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useDictionary } from "next-intlayer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";
import dictionary from "./page.content";
import { MfaChallenge } from "./mfa-challenge";
import { createMfaState, type MfaState, readMfaState, saveMfaState } from "./use-mfa-challenge";
import { clearResetConfirmation } from "../forgot-password/password-reset-storage";

type FormValues = { email: string; password: string; confirmation: string };
type Mode = "login" | "signup";

const subscribe = () => () => {};

export function LoginForm({ locale }: { locale: "fr" | "en" }) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return ready ? <LoginFormContent locale={locale} /> : null;
}

function LoginFormContent({ locale }: { locale: "fr" | "en" }) {
  const content = useDictionary(dictionary, locale);
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [mfa, setMfa] = useState<MfaState | null>(readMfaState);
  const schema = z.object({
    email: z.string().trim().email({ error: () => content.invalidEmail.value }),
    password: z.string().min(1, { error: () => content.requiredPassword.value }),
    confirmation: z.string(),
  }).superRefine((values, ctx) => {
    if (mode === "signup" && values.password.length < 8) {
      ctx.addIssue({ code: "custom", path: ["password"], message: content.shortPassword.value });
    }
    if (mode === "signup" && values.password !== values.confirmation) {
      ctx.addIssue({ code: "custom", path: ["confirmation"], message: content.passwordsMismatch.value });
    }
  });
  const {
    register,
    handleSubmit,
    clearErrors,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", confirmation: "" },
  });

  async function submit(values: FormValues) {
    let retryAfter: string | null = null;
    const fetchOptions = {
      onResponse: ({ response }: { response: Response }) => {
        retryAfter = response.headers.get("X-Retry-After");
      },
    };
    try {
      const result = mode === "login"
        ? await authClient.signIn.email({ email: values.email, password: values.password }, fetchOptions)
        : await authClient.signUp.email({ name: values.email, email: values.email, password: values.password }, fetchOptions);

      if (result.error) {
        const error = result.error;
        const message = error.status === 429
          ? retryAfter && /^\d+$/.test(retryAfter)
            ? content.rateLimited.value.replace("{seconds}", retryAfter)
            : content.rateLimitedGeneric.value
          : error.code === "INVALID_EMAIL_OR_PASSWORD"
            ? content.invalidCredentials.value
            : error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
              ? content.emailTaken.value
              : content.genericError.value;
        setError("root", { message });
        return;
      }

      if (result.data && "twoFactorRedirect" in result.data && result.data.twoFactorRedirect) {
        const methods = "twoFactorMethods" in result.data && Array.isArray(result.data.twoFactorMethods)
          ? result.data.twoFactorMethods.filter((method): method is "totp" | "otp" => method === "totp" || method === "otp")
          : [];
        if (!methods.length) {
          setError("root", { message: content.genericError.value });
          return;
        }
        const next = createMfaState(methods);
        saveMfaState(next);
        setMfa(next);
        return;
      }

      router.push(`/${locale}/connected`);
      router.refresh();
    } catch {
      setError("root", { message: content.genericError.value });
    }
  }

  function changeMode(next: Mode) {
    setMode(next);
    clearErrors();
  }

  if (mfa) {
    return <MfaChallenge locale={locale} state={mfa} onChange={setMfa} onExit={(expired) => {
      saveMfaState(null);
      setMfa(null);
      reset();
      if (expired) setError("root", { message: content.mfaExpired.value });
    }} />;
  }

  return (
    <AuthCard
      title={mode === "login" ? content.loginTitle : content.signupTitle}
      subtitle={mode === "login" ? content.loginSubtitle : content.signupSubtitle}
    >
      <div role="tablist" aria-label={content.login.value} className="flex border-b border-white/40">
        {(["login", "signup"] as const).map((tab) => (
          <button
            key={tab}
            id={`${tab}-tab`}
            type="button"
            role="tab"
            aria-selected={mode === tab}
            aria-controls="auth-panel"
            tabIndex={mode === tab ? 0 : -1}
            disabled={isSubmitting}
            onClick={() => changeMode(tab)}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                event.preventDefault();
                const next = tab === "login" ? "signup" : "login";
                changeMode(next);
                document.getElementById(`${next}-tab`)?.focus();
              }
            }}
            className={`flex-1 border-b-2 pb-3 text-s font-medium focus-visible:outline focus-visible:outline-white ${mode === tab ? "border-primary-200 text-primary-200" : "border-transparent text-white/80"}`}
          >
            {tab === "login" ? content.login : content.signup}
          </button>
        ))}
      </div>
      <div id="auth-panel" role="tabpanel" aria-labelledby={`${mode}-tab`}>
        <form className="mt-6 flex flex-col gap-4" noValidate onSubmit={handleSubmit(submit)}>
          <div>
            <label htmlFor="auth-email" className="sr-only">{content.email}</label>
            <Input
              {...register("email")}
              id="auth-email"
              type="email"
              autoComplete="email"
              placeholder={content.email.value}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
              className="h-[49px] rounded-[8px] border-[1.4px] border-white/40 bg-white/5 px-4 focus-within:border-white/60"
              inputClassName="h-full text-s text-white placeholder:text-white/60"
            />
            {errors.email && <p id="email-error" role="alert" className="mt-2 text-sx text-danger">{errors.email.message}</p>}
          </div>
          <PasswordInput
            {...register("password")}
            appearance="auth"
            label={content.password}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            errorMessage={errors.password?.message}
            visibilityLabels={{ show: content.showPassword.value, hide: content.hidePassword.value }}
          />
          {mode === "signup" && (
            <PasswordInput
              {...register("confirmation")}
              appearance="auth"
              label={content.confirmation}
              autoComplete="new-password"
              errorMessage={errors.confirmation?.message}
              visibilityLabels={{ show: content.showPassword.value, hide: content.hidePassword.value }}
            />
          )}
          {mode === "login" && (
            <Link href={`/${locale}/forgot-password`} onClick={clearResetConfirmation} className="text-sx text-primary-200 hover:text-white">
              {content.forgot}
            </Link>
          )}
          {errors.root?.message && <p role="alert" className="text-sx text-danger">{errors.root.message}</p>}
          <Button type="submit" variant="primary" alignment="center" isLoading={isSubmitting} className="mt-4 h-[50px] w-full text-s">
            {mode === "login" ? content.loginAction : content.signupAction}
          </Button>
        </form>
      </div>
      <p className="mt-9 text-center text-sx text-white/80">
        {content.terms} <span aria-hidden="true" className="mx-2">|</span> {content.privacy}
      </p>
    </AuthCard>
  );
}
