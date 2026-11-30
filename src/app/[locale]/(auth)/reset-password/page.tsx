import { Locales } from "intlayer";
import { notFound } from "next/navigation";
import { ResetPasswordForm } from "./reset-password-form";

export const instant = false;

export default async function ResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string | string[]; error?: string | string[] }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (locale !== Locales.ENGLISH && locale !== Locales.FRENCH) notFound();
  const token = typeof query.token === "string" && !query.error ? query.token : "";
  return <ResetPasswordForm locale={locale} token={token} />;
}
