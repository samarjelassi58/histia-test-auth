import { Locales } from "intlayer";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const instant = false;

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== Locales.ENGLISH && locale !== Locales.FRENCH) notFound();

  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect(`/${locale}/connected`);

  return <LoginForm locale={locale} />;
}
