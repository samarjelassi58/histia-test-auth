import { getIntlayer, Locales } from "intlayer";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

export const instant = false;

export default async function EmailPreviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== Locales.ENGLISH && locale !== Locales.FRENCH) notFound();

  const content = getIntlayer("reset-email-preview", locale);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-8">
      <div className="max-w-[720px] text-center text-sm text-white/80">
        <p>{content.preview}</p>
        <Link className="underline underline-offset-4 hover:text-white focus-visible:outline focus-visible:outline-2" href={`/${locale}/code`}>
          {content.realLink}
        </Link>
      </div>

      <article className="w-full max-w-[720px] bg-[linear-gradient(150deg,#4b408c_0%,#272149_55%,#17132a_100%)] px-6 py-12 sm:px-[100px]">
        <div className="flex flex-col items-center gap-6">
          <div className="flex items-center gap-2 text-[24px] font-semibold">
            <Image src="/stolos-logo.svg" alt="" width={32} height={32} />
            <span>{content.brand}</span>
          </div>

          <div className="relative flex w-full flex-col items-center gap-12 overflow-hidden rounded-[12px] border border-white/[0.08] bg-black/30 px-6 py-12 shadow-[0_1px_5px_rgba(0,0,0,0.2),0_6px_16px_rgba(0,0,0,0.16)]">
            <Image className="pointer-events-none absolute -bottom-12 right-0 opacity-[0.06]" src="/stolos-logo.svg" alt="" width={190} height={188} />
            <h1 className="relative text-center text-[20px] font-semibold">{content.title}</h1>
            <button type="button" disabled className="relative rounded-[4px] bg-[#5e4fb0] px-4 py-3 text-[14px] font-semibold text-white">
              {content.action}
            </button>
            <div className="relative flex w-full flex-col gap-6 text-[14px] leading-5 text-white/80">
              <div className="flex flex-col gap-4">
                <p>{content.request}</p>
                <p>{content.ignore}</p>
              </div>
              <p>{content.copyLink} <span className="break-words text-white/60">{content.placeholder}</span></p>
            </div>
          </div>

          <p className="text-center text-[12px] leading-4 text-white/60">{content.footer}</p>
        </div>
      </article>
    </main>
  );
}
