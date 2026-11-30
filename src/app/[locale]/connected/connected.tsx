"use client";

import { useDictionary } from "next-intlayer";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import dictionary from "../(auth)/login/page.content";

export function Connected({ locale, email }: { locale: "fr" | "en"; email: string }) {
  const content = useDictionary(dictionary, locale);
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function signOut() {
    setLoading(true);
    setError(false);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError(true);
        return;
      }
      router.push(`/${locale}/login`);
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-m font-semibold">{content.connected}</h1>
      <p>{email}</p>
      {error && <p role="alert" className="text-danger">{content.signOutError}</p>}
      <Button variant="primary" size="lg" alignment="center" isLoading={loading} onClick={signOut}>
        {content.signOut}
      </Button>
    </main>
  );
}
