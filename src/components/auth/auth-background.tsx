"use client";

import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useIntlayer } from "next-intlayer";
import { useState, type ReactNode } from "react";
import { CompanyCard } from "@/components/company/company-card";
import { CompanyStatus } from "@/components/company/company-status";
import { fetchCompanies } from "@/components/company/fetch-companies";

const cardPositions = [
  { top: "5.28%", left: -136, status: CompanyStatus.CLOSED },
  { top: "29.35%", left: -283, status: CompanyStatus.ACTIVE },
  { top: "54.35%", left: -114, status: CompanyStatus.ACTIVE },
  { top: "79.26%", left: -207, status: CompanyStatus.ACQUIRED },
  { top: "6.11%", right: -117, status: CompanyStatus.CLOSED },
  { top: "30.19%", right: -266, status: CompanyStatus.CLOSED },
  { top: "55.46%", right: -156, status: CompanyStatus.CLOSED },
  { top: "78.43%", right: -271, status: CompanyStatus.CLOSED },
];

function BackgroundContent({ children, locale }: { children: ReactNode; locale: "fr" | "en" }) {
  const content = useIntlayer("company-preview", locale);
  const { data, isPending, isError } = useQuery({
    queryKey: ["companies"],
    queryFn: fetchCompanies,
  });
  const cards = data?.length
    ? cardPositions.flatMap(({ status, ...position }) => {
        const company = data.find((item) => item.status === status);
        return company ? [{ company, position }] : [];
      })
    : [];
  const missingVariant = !!data?.length && cards.length !== cardPositions.length;

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-[#1c1835]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ zoom: "min(1, calc(100vw / 1920px))" }}
      >
        <div className="absolute top-[-112px] left-1/2 h-[249px] w-[770px] -translate-x-1/2 rounded-[50%] bg-[#5e4fb0] opacity-80 blur-[144px]" />
        <div className="absolute top-[-58px] left-1/2 h-[142px] w-[354px] -translate-x-1/2 rounded-[50%] bg-[#9e96cf] opacity-60 blur-[117px]" />
        <div className="absolute bottom-[-210.33px] left-1/2 h-[354.33px] w-[1094px] -translate-x-1/2 rounded-[50%] bg-[#5e4fb0] opacity-80 blur-[180px]" />
        <div className="absolute bottom-[-135px] left-1/2 h-[203px] w-[595px] -translate-x-1/2 rounded-[50%] bg-[#7e73bf] opacity-50 blur-[81px]" />
        {!missingVariant && cards.map(({ position, company }, index) => (
            <div key={index} className="absolute w-[552px]" style={position}>
              <CompanyCard company={company} locale={locale} />
            </div>
        ))}
      </div>
      <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 p-6">
        {isPending && <p role="status">{content.loading}</p>}
        {isError && <p role="alert">{content.error}</p>}
        {!isError && missingVariant && <p role="alert">{content.incomplete}</p>}
        {data && data.length === 0 && <p role="status">{content.empty}</p>}
        {children}
      </main>
    </div>
  );
}

export function AuthBackground({ children, locale }: { children: ReactNode; locale: "fr" | "en" }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <BackgroundContent locale={locale}>{children}</BackgroundContent>
    </QueryClientProvider>
  );
}
