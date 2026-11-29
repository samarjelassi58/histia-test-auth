import { CompanyStatus } from "@/components/company/company-status";
import type { Company } from "@/components/company/company";
import doctolibLogo from "@/components/company/doctolib.png";
import doctolibBackgroundLogo from "@/components/company/doctolib-background.png";

const companies = [
  {
    id: "doctolib",
    name: "Doctolib",
    logo: doctolibLogo.src,
    backgroundLogo: doctolibBackgroundLogo.src,
    logoBackgroundColor: "#1379cd",
    description: {
      fr: "Plateforme numérique facilitant la prise de rendez-vous médicaux et la gestion des consultations",
      en: "Digital platform that facilitates booking medical appointments and managing consultations",
    },
    sectors: ["HEALTHCARE", "SOFTWARE", "ARTIFICIAL_INTELLIGENCE"],
    status: CompanyStatus.CLOSED,
  },
] satisfies Company[];

export function GET() {
  return Response.json(companies);
}
