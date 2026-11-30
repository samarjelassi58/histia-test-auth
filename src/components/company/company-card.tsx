import Image from "next/image";
import { useIntlayer } from "next-intlayer";
import { useId } from "react";
import { SectorTag } from "@/components/sectors/sector-tag";
import { CompanyStatus } from "./company-status";
import type { Company } from "./company";

type Props = {
  company: Company;
  locale: "fr" | "en";
};

export function CompanyCard({ company, locale }: Props) {
  const content = useIntlayer("company-card", locale);
  const maskId = useId();
  const gradientId = useId();
  const imageClipId = useId();
  const badge = company.status === CompanyStatus.ACQUIRED
    ? content.acquired
    : company.status === CompanyStatus.CLOSED || company.status === CompanyStatus.INACTIVE
      ? content.closed
      : null;

  return (
    <article className="relative flex min-h-[160px] w-full max-w-[552px] flex-col gap-[19px] rounded-[10px] bg-black/30 p-[18px] opacity-30 shadow-[0_0_30px_2px_rgba(255,255,255,0.15)]">
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden rounded-[10px]"
      >
        <defs>
          <radialGradient id={gradientId} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(-3.49999 -5) rotate(22.9752) scale(471.394)">
            <stop offset="0" stopColor="black" stopOpacity="0.3" />
            <stop offset="0.389289" stopColor="black" stopOpacity="0" />
          </radialGradient>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="-70" y="-177" width="540" height="540" style={{ maskType: "alpha" }}>
            <rect x="-70" y="-177" width="540" height="540" fill={`url(#${gradientId})`} />
          </mask>
          <clipPath id={imageClipId} clipPathUnits="userSpaceOnUse">
            <rect x="-62.7266" y="-60.7305" width="237.5" height="237.5" rx="100" />
          </clipPath>
        </defs>
        <g mask={`url(#${maskId})`}>
          <rect x="-94" y="-92" width="300" height="300" rx="100" fill={company.logoBackgroundColor} />
          <image href={company.backgroundLogo} x="-62.7266" y="-60.7305" width="237.5" height="237.5" clipPath={`url(#${imageClipId})`} />
        </g>
      </svg>
      <div className="relative flex flex-col gap-[15px]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Image src={company.logo} alt="" width={38} height={38} className="shrink-0 rounded-full" />
            <h2 className="truncate text-[20px] leading-[24px] font-bold tracking-normal">{company.name}</h2>
          </div>
          {badge && (
            <span className={`rounded-xs px-2 py-1 text-xs leading-[16px] font-medium tracking-normal ${company.status === CompanyStatus.ACQUIRED ? "bg-[#ffc20a]/10 text-[#ffc20a]" : "bg-[#d46b75]/10 text-[#e75261]"}`}>
              {badge}
            </span>
          )}
        </div>
        <p className="max-w-[378px] text-[13px] leading-[18px] font-normal tracking-normal">{company.description[locale]}</p>
      </div>
      <div className="relative flex flex-wrap gap-x-[26px] [&>div]:py-0">
        {company.sectors.map((sector) => (
          <SectorTag key={sector} sector={sector} label={content.sectors[sector].value} isMonochrome className="[&_p]:leading-[16px]" />
        ))}
      </div>
    </article>
  );
}
