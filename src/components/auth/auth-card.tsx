import Image from "next/image";
import type { ReactNode } from "react";

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: ReactNode;
  subtitle: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full max-w-[595px] flex-col items-center gap-[61px] md:mb-[97px] md:-translate-x-[0.5px] md:[zoom:min(1,calc(100vw/1920px),calc(100vh/1080px))]">
      <Image src="/stolos-logo.svg" alt="" width={169} height={167} loading="eager" />
      <section className="flex min-h-[567px] w-full flex-col items-center gap-4xl rounded-m bg-[rgba(255,255,255,0.03)] px-xl py-3xl shadow-[0_30px_40px_rgba(0,0,0,0.3)] sm:p-4xl">
        <header className="w-full text-center">
          <h1 className="text-[28px] leading-[34px] font-semibold tracking-normal">{title}</h1>
          <p className="mt-2 text-s text-white/60">{subtitle}</p>
        </header>
        <div className="w-full max-w-[479px]">{children}</div>
      </section>
    </div>
  );
}
