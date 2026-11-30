import { test, expect } from "./helpers/accounts";
import { signIn } from "./helpers/auth";

test("réinitialisation réelle puis connexion avec le nouveau mot de passe", async ({ page, accounts }) => {
  const account = await accounts.create("none");
  await page.goto("/fr/login");
  await page.getByRole("link", { name: "Mot de passe oublié ?" }).click();
  await expect(page).toHaveURL(/\/fr\/forgot-password$/);
  await page.getByRole("textbox", { name: "Adresse courriel" }).fill(account.email);
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByRole("heading", { name: "Vérifiez votre boîte courriel" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Renvoyer le lien dans/ })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Vérifiez votre boîte courriel" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Renvoyer le lien dans/ })).toBeDisabled();
  const link = await accounts.resetLink(account);
  if (!link) throw new Error("Le lien de réinitialisation n'a pas été enregistré.");
  await page.goto(link);
  await page.getByLabel("Nouveau mot de passe", { exact: true }).fill("Nouveau-Test-2026");
  await page.getByLabel("Confirmer le mot de passe").fill("Nouveau-Test-2026");
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page.getByRole("heading", { name: "Mot de passe modifié" })).toBeVisible();
  await signIn(page, account.email, "Nouveau-Test-2026");
  await expect(page).toHaveURL(/\/fr\/connected$/);
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await page.goto(link);
  await expect(page.locator("main").getByRole("alert")).toContainText("lien est invalide ou expiré");
});

test("adresse inexistante : même message de confirmation", async ({ page, accounts }) => {
  await page.goto("/fr/forgot-password");
  await page.getByLabel("Adresse courriel").fill(accounts.reserve());
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByRole("heading", { name: "Vérifiez votre boîte courriel" })).toBeVisible();
  await expect(page.getByText("Si un compte est associé à cette adresse", { exact: false })).toBeVisible();
});

test("retour à la connexion puis nouvelle demande : formulaire vide et délai conservé", async ({ page, accounts }) => {
  await page.goto("/fr/forgot-password");
  await page.getByLabel("Adresse courriel").fill(accounts.reserve());
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByRole("heading", { name: "Vérifiez votre boîte courriel" })).toBeVisible();
  await page.getByRole("link", { name: "Retour à la connexion" }).click();
  await expect(page).toHaveURL(/\/fr\/login$/);
  await page.getByRole("link", { name: "Mot de passe oublié ?" }).click();
  await expect(page).toHaveURL(/\/fr\/forgot-password$/);
  await expect(page.getByRole("heading", { name: "Mot de passe oublié ?" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Adresse courriel" })).toBeEmpty();
  await expect(page.getByRole("button", { name: /Renvoyer le lien dans/ })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Adresse courriel" })).toBeEmpty();
  await expect(page.getByRole("button", { name: /Renvoyer le lien dans/ })).toBeDisabled();
});

test("retour avec le navigateur puis nouvelle demande", async ({ page, accounts }) => {
  await page.goto("/fr/login");
  await page.getByRole("link", { name: "Mot de passe oublié ?" }).click();
  await expect(page).toHaveURL(/\/fr\/forgot-password$/);
  await page.getByRole("textbox", { name: "Adresse courriel" }).fill(accounts.reserve());
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByRole("heading", { name: "Vérifiez votre boîte courriel" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/fr\/login$/);
  await page.getByRole("link", { name: "Mot de passe oublié ?" }).click();
  await expect(page.getByRole("heading", { name: "Mot de passe oublié ?" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Adresse courriel" })).toBeEmpty();
  await expect(page.getByRole("button", { name: /Renvoyer le lien dans/ })).toBeDisabled();
});

test("lien expiré : réponse réelle du serveur", async ({ page, accounts }) => {
  const account = await accounts.create("none");
  await page.goto("/fr/forgot-password");
  await page.getByLabel("Adresse courriel").fill(account.email);
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByRole("heading", { name: "Vérifiez votre boîte courriel" })).toBeVisible();
  const link = await accounts.resetLink(account);
  if (!link) throw new Error("Le lien de réinitialisation n'a pas été enregistré.");
  await accounts.expireResetLink(account);
  await page.goto(link);
  await expect(page.locator("main").getByRole("alert")).toContainText("lien est invalide ou expiré");
});

test("limitation du serveur : délai conservé après rechargement", async ({ page, accounts }) => {
  const email = accounts.reserve();
  await page.goto("/fr/forgot-password");
  const firstStatus = await page.evaluate(async (address) => {
    const response = await fetch("/api/auth/request-password-reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: address, redirectTo: "/fr/reset-password" }),
    });
    return response.status;
  }, email);
  expect(firstStatus).toBe(200);
  await page.getByLabel("Adresse courriel").fill(email);
  const response = page.waitForResponse((result) =>
    result.url().endsWith("/api/auth/request-password-reset") && result.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  expect((await response).status()).toBe(429);
  await expect(page.locator("main").getByRole("alert")).toContainText("Trop de demandes");
  await expect(page.getByRole("button", { name: /Renvoyer le lien dans/ })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole("button", { name: /Renvoyer le lien dans/ })).toBeDisabled();
});

test("lien invalide et validations du nouveau mot de passe", async ({ page }) => {
  await page.goto("/fr/reset-password?error=INVALID_TOKEN");
  await expect(page.locator("main").getByRole("alert")).toContainText("lien est invalide ou expiré");
  await page.goto("/fr/reset-password?token=invalid");
  await page.getByLabel("Nouveau mot de passe", { exact: true }).fill("short");
  await page.getByLabel("Confirmer le mot de passe").fill("different");
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "au moins 8 caractères" })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "ne correspondent pas" })).toBeVisible();
  await page.getByLabel("Nouveau mot de passe", { exact: true }).fill("Valide-Test-2026");
  await page.getByLabel("Confirmer le mot de passe").fill("Valide-Test-2026");
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("lien est invalide ou expiré");
});

test("parcours mot de passe oublié en anglais", async ({ page, accounts }) => {
  await page.goto("/en/forgot-password");
  await page.getByLabel("Email address").fill(accounts.reserve());
  await page.getByRole("button", { name: "Send link" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
});
