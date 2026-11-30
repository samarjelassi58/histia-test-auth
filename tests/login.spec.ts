import { test, expect } from "./helpers/accounts";
import { signIn } from "./helpers/auth";

test("connexion sans MFA avec un compte temporaire", async ({ page, accounts }) => {
  const account = await accounts.create("none");
  await signIn(page, account.email, account.password);
  await expect(page).toHaveURL(/\/fr\/connected$/);
  await expect(page.getByText(account.email)).toBeVisible();
});

test("identifiants incorrects", async ({ page, accounts }) => {
  const account = await accounts.create("none");
  await signIn(page, account.email, "incorrect-password");
  await expect(page.locator("main").getByRole("alert")).toContainText("Adresse courriel ou mot de passe incorrect");
});

test("déconnexion et retour à la connexion", async ({ page, accounts }) => {
  const account = await accounts.create("none");
  await signIn(page, account.email, account.password);
  await expect(page).toHaveURL(/\/fr\/connected$/);
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/fr\/login$/);
  await expect(page.getByLabel("Adresse courriel")).toBeVisible();
});

test("page protégée inaccessible sans session", async ({ page }) => {
  await page.goto("/fr/connected");
  await expect(page).toHaveURL(/\/fr\/login$/);
});
