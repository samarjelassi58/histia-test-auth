import type { CompanyStatus } from "./company-status";
import type { Sector } from "@/components/sectors/sectors";

export type Company = {
  id: string;
  name: string;
  logo: string;
  backgroundLogo: string;
  logoBackgroundColor: string;
  description: { fr: string; en: string };
  sectors: Sector[];
  status: CompanyStatus;
};
