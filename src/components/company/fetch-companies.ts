import type { Company } from "./company";

export async function fetchCompanies(): Promise<Company[]> {
  const response = await fetch("/api/companies");
  if (!response.ok) {
    throw new Error(`Failed to load companies: ${response.status}`);
  }
  return response.json();
}
