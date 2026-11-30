import { test, expect } from "./helpers/accounts";
import { signUp } from "./helpers/auth";

test("inscription réussie avec une adresse temporaire", async ({ page, accounts }) => {
  const email = accounts.reserve();
  await signUp(page, email, "Playwright-Test-2026");
  await expect(page).toHaveURL(/\/fr\/connected$/);
  await expect(page.getByText(email)).toBeVisible();
});

test("inscription avec une adresse déjà utilisée", async ({ page, accounts }) => {
  const account = await accounts.create("none");
  await signUp(page, account.email, account.password);
  await expect(page.locator("main").getByRole("alert")).toContainText("Cette adresse courriel est déjà utilisée");
});

test("mot de passe trop court", async ({ page }) => {
  await signUp(page, "input@example.com", "short");
  await expect(page.locator("main").getByRole("alert")).toContainText("au moins 8 caractères");
});

test("confirmation différente du mot de passe", async ({ page }) => {
  await signUp(page, "input@example.com", "valid-password", "different-password");
  await expect(page.locator("main").getByRole("alert")).toContainText("Les mots de passe ne correspondent pas");
});

test("adresse courriel invalide", async ({ page }) => {
  await signUp(page, "invalid-address", "valid-password");
  await expect(page.locator("main").getByRole("alert")).toContainText("Saisissez une adresse courriel valide");
});
