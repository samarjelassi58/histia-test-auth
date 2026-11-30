import { Locales } from "intlayer";
import { notFound } from "next/navigation";
import { ForgotPasswordForm } from "./forgot-password-form";

export const instant = false;

export default async function ForgotPasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== Locales.ENGLISH && locale !== Locales.FRENCH) notFound();
  return <ForgotPasswordForm locale={locale} />;
}
