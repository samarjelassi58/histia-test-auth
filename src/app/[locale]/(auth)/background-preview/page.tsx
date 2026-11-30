"use client";

import { useIntlayer } from "next-intlayer";

export default function BackgroundPreviewPage() {
  const content = useIntlayer("company-preview");

  return <h1 className="text-m font-semibold">{content.title}</h1>;
}
