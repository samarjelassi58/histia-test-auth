import type { ReactNode } from "react";
import { Locales } from "intlayer";
import { notFound } from "next/navigation";
import { AuthBackground } from "@/components/auth/auth-background";

export default async function AuthLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== Locales.ENGLISH && locale !== Locales.FRENCH) {
    notFound();
  }

  return <AuthBackground locale={locale}>{children}</AuthBackground>;
}
