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

test("adresse vide ou invalide : aucune demande envoyée", async ({ page }) => {
  let requests = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/auth/request-password-reset")) requests++;
  });
  await page.goto("/fr/forgot-password");
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Saisissez une adresse courriel valide");
  await page.getByLabel("Adresse courriel").fill("adresse-invalide");
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Saisissez une adresse courriel valide");
  expect(requests).toBe(0);
});

test("erreur serveur pendant la demande : message clair et nouvelle tentative possible", async ({ page, accounts }) => {
  await page.route("**/api/auth/request-password-reset", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ message: "Unavailable" }) }),
  );
  await page.goto("/fr/forgot-password");
  await page.getByLabel("Adresse courriel").fill(accounts.reserve());
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Une erreur est survenue");
  await page.unroute("**/api/auth/request-password-reset");
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByRole("heading", { name: "Vérifiez votre boîte courriel" })).toBeVisible();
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

test("renvoi après 30 secondes : ancien lien invalide, nouveau lien utilisable", async ({ page, accounts }) => {
  test.setTimeout(90_000);
  const account = await accounts.create("none");
  await page.goto("/fr/forgot-password");
  await page.getByLabel("Adresse courriel").fill(account.email);
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByRole("button", { name: /Renvoyer le lien dans/ })).toBeDisabled();
  const firstLink = await accounts.resetLink(account);
  if (!firstLink) throw new Error("Le premier lien de réinitialisation est introuvable.");

  const resend = page.getByRole("button", { name: "Renvoyer le lien", exact: true });
  await expect(resend).toBeEnabled({ timeout: 40_000 });
  await resend.click();
  await expect(page.getByRole("button", { name: /Renvoyer le lien dans/ })).toBeDisabled();
  const secondLink = await accounts.resetLink(account);
  if (!secondLink || secondLink === firstLink) throw new Error("Le nouveau lien est introuvable ou identique.");
  await page.goto(firstLink);
  await expect(page.locator("main").getByRole("alert")).toContainText("lien est invalide ou expiré");
  await test.info().attach("Ancien lien refusé", { body: await page.screenshot(), contentType: "image/png" });
  await page.goto(secondLink);
  await page.getByLabel("Nouveau mot de passe", { exact: true }).fill("Nouveau-Test-2026");
  await page.getByLabel("Confirmer le mot de passe").fill("Nouveau-Test-2026");
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page.getByRole("heading", { name: "Mot de passe modifié" })).toBeVisible();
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

test("sept caractères refusés, huit acceptés et ancien mot de passe refusé", async ({ page, accounts }) => {
  const account = await accounts.create("none");
  await page.goto("/fr/forgot-password");
  await page.getByLabel("Adresse courriel").fill(account.email);
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByRole("heading", { name: "Vérifiez votre boîte courriel" })).toBeVisible();
  const link = await accounts.resetLink(account);
  if (!link) throw new Error("Le lien de réinitialisation est introuvable.");
  await page.goto(link);
  const password = page.getByLabel("Nouveau mot de passe", { exact: true });
  const confirmation = page.getByLabel("Confirmer le mot de passe");
  await password.fill("1234567");
  await confirmation.fill("1234567");
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("au moins 8 caractères");
  await password.fill("12345678");
  await confirmation.fill("12345678");
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page.getByRole("heading", { name: "Mot de passe modifié" })).toBeVisible();
  await signIn(page, account.email, account.password);
  await expect(page.locator("main").getByRole("alert")).toContainText("mot de passe incorrect");
  await signIn(page, account.email, "12345678");
  await expect(page).toHaveURL(/\/fr\/connected$/);
});

test("erreur serveur pendant la modification : nouvelle tentative possible", async ({ page, accounts }) => {
  const account = await accounts.create("none");
  await page.goto("/fr/forgot-password");
  await page.getByLabel("Adresse courriel").fill(account.email);
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByRole("heading", { name: "Vérifiez votre boîte courriel" })).toBeVisible();
  const link = await accounts.resetLink(account);
  if (!link) throw new Error("Le lien de réinitialisation est introuvable.");
  await page.goto(link);
  await page.getByLabel("Nouveau mot de passe", { exact: true }).fill("Nouveau-Test-2026");
  await page.getByLabel("Confirmer le mot de passe").fill("Nouveau-Test-2026");
  await page.route("**/api/auth/reset-password", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ message: "Unavailable" }) }),
  );
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Une erreur est survenue");
  await page.unroute("**/api/auth/reset-password");
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page.getByRole("heading", { name: "Mot de passe modifié" })).toBeVisible();
});

test("parcours complet de réinitialisation en anglais", async ({ page, accounts }) => {
  const account = await accounts.create("none");
  await page.goto("/en/forgot-password");
  await page.getByLabel("Email address").fill(account.email);
  await page.getByRole("button", { name: "Send link" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  const link = await accounts.resetLink(account);
  if (!link) throw new Error("Le lien de réinitialisation est introuvable.");
  await page.goto(link);
  await expect(page).toHaveURL(/\/en\/reset-password\?token=/);
  await page.getByLabel("New password", { exact: true }).fill("Nouveau-Test-2026");
  await page.getByLabel("Confirm password").fill("Nouveau-Test-2026");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { name: "Password changed" })).toBeVisible();
  await page.getByRole("link", { name: "Back to sign in" }).click();
  await expect(page).toHaveURL(/\/en\/login$/);
});
