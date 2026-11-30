import type { Page } from "@playwright/test";

export async function signIn(page: Page, email: string, password: string) {
  await page.goto("/fr/login");
  await page.getByLabel("Adresse courriel").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
}

export async function signUp(page: Page, email: string, password: string, confirmation = password) {
  await page.goto("/fr/login");
  await page.getByRole("tab", { name: "Inscription" }).click();
  await page.getByLabel("Adresse courriel").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByLabel("Confirmer le mot de passe").fill(confirmation);
  await page.getByRole("button", { name: "S'inscrire" }).click();
}

export async function enterCode(page: Page, code: string) {
  await page.getByLabel("Chiffre 1 du code").fill(code);
}
