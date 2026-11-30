"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useDictionary } from "next-intlayer";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";
import dictionary from "../forgot-password/page.content";
import { saveResetRequest } from "../forgot-password/password-reset-storage";

export function ResetPasswordForm({ locale, token }: { locale: "fr" | "en"; token: string }) {
  const content = useDictionary(dictionary, locale);
  const [invalid, setInvalid] = useState(!token);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const schema = z.object({
    password: z.string().min(8, { error: () => content.shortPassword.value }),
    confirmation: z.string(),
  }).refine((value) => value.password === value.confirmation, {
    path: ["confirmation"],
    error: () => content.mismatch.value,
  });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ password: string; confirmation: string }>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmation: "" },
  });

  async function submit({ password }: { password: string }) {
    setError("");
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) {
        if (result.error.code === "INVALID_TOKEN") setInvalid(true);
        else setError(content.genericError.value);
        return;
      }
      saveResetRequest(null);
      setSuccess(true);
    } catch (error) {
      console.error("Unable to reset password", error);
      setError(content.genericError.value);
    }
  }

  return (
    <AuthCard title={success ? content.successTitle : content.newTitle} subtitle={success ? content.successHelp : content.newHelp} variant="mfa">
      {success ? (
        <div className="text-center"><Link href={`/${locale}/login`} className="text-sx text-primary-200 hover:text-white">{content.back}</Link></div>
      ) : invalid ? (
        <div className="flex flex-col items-center gap-6">
          <p role="alert" className="text-center text-sx text-danger">{content.invalidToken}</p>
          <Link href={`/${locale}/forgot-password`} className="text-sx text-primary-200 hover:text-white">{content.requestNew}</Link>
          <Link href={`/${locale}/login`} className="text-sx text-primary-200 hover:text-white">{content.back}</Link>
        </div>
      ) : (
        <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit(submit)}>
          <PasswordInput {...register("password")} appearance="auth" label={content.password} autoComplete="new-password"
            errorMessage={errors.password?.message} visibilityLabels={{ show: content.showPassword.value, hide: content.hidePassword.value }} />
          <PasswordInput {...register("confirmation")} appearance="auth" label={content.confirmation} autoComplete="new-password"
            errorMessage={errors.confirmation?.message} visibilityLabels={{ show: content.showPassword.value, hide: content.hidePassword.value }} />
          {error && <p role="alert" className="text-sx text-danger">{error}</p>}
          <Button type="submit" variant="primary" alignment="center" isLoading={isSubmitting} className="mt-4 h-[50px] w-full text-s">{content.save}</Button>
          <Link href={`/${locale}/login`} className="mt-2 text-center text-sx text-primary-200 hover:text-white">{content.back}</Link>
        </form>
      )}
    </AuthCard>
  );
}
