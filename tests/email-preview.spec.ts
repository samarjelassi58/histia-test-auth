import { expect, test } from "@playwright/test";

test("aperçu du courriel en français et anglais", async ({ page }) => {
  await page.goto("/fr/email");
  await expect(page.getByRole("heading", { name: "Réinitialisez votre mot de passe" })).toBeVisible();
  await expect(page.getByText("Aperçu du courriel : aucun message réel n’est envoyé.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Choisir un nouveau mot de passe" })).toBeDisabled();
  await expect(page.getByRole("link", { name: "Voir le lien de test sur la page des codes" })).toHaveAttribute("href", "/fr/code");
  await expect(page.locator("article a")).toHaveCount(0);

  await page.goto("/en/email");
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await expect(page.getByText("Email preview: no actual email is sent.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Choose a new password" })).toBeDisabled();
  await expect(page.getByRole("link", { name: "View the test link on the codes page" })).toHaveAttribute("href", "/en/code");
  await expect(page.locator("article a")).toHaveCount(0);
});

test("l’URL sans langue ouvre l’aperçu", async ({ page }) => {
  await page.goto("/email");
  await expect(page).toHaveURL(/\/(fr|en)\/email$/);
  await expect(page.locator("article h1")).toBeVisible();
});
