import { CompanyStatus } from "@/components/company/company-status";
import type { Company } from "@/components/company/company";
import doctolibLogo from "@/components/company/doctolib.png";
import doctolibBackgroundLogo from "@/components/company/doctolib-background.png";

const doctolib = {
  name: "Doctolib",
  logo: doctolibLogo.src,
  backgroundLogo: doctolibBackgroundLogo.src,
  logoBackgroundColor: "#1379cd",
  description: {
    fr: "Plateforme numérique facilitant la prise de rendez-vous médicaux et la gestion des consultations",
    en: "Digital platform that facilitates booking medical appointments and managing consultations",
  },
  sectors: ["HEALTHCARE", "SOFTWARE", "ARTIFICIAL_INTELLIGENCE"],
} satisfies Omit<Company, "id" | "status">;

// These examples reproduce the status variants in the Figma mockup.
const companies = [
  { ...doctolib, id: "doctolib-closed", status: CompanyStatus.CLOSED },
  { ...doctolib, id: "doctolib-active", status: CompanyStatus.ACTIVE },
  { ...doctolib, id: "doctolib-acquired", status: CompanyStatus.ACQUIRED },
] satisfies Company[];

export function GET() {
  return Response.json(companies);
}
