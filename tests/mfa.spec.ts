import { test, expect } from "./helpers/accounts";
import { enterCode, signIn } from "./helpers/auth";

test("code d'application valide : connexion réelle", async ({ page, accounts }) => {
  const account = await accounts.create("totp");
  await signIn(page, account.email, account.password);
  await expect(page.getByLabel("Chiffre 1 du code")).toBeVisible();
  await accounts.captureChallenge(account);
  await enterCode(page, await accounts.totp(account));
  await expect(page).toHaveURL(/\/fr\/connected$/);
  await expect(page.getByText(account.email)).toBeVisible();
});

test("code d'application incorrect : API réelle", async ({ page, accounts }) => {
  const account = await accounts.create("totp");
  await signIn(page, account.email, account.password);
  await expect(page.getByLabel("Chiffre 1 du code")).toBeVisible();
  await accounts.captureChallenge(account);
  const validCode = await accounts.totp(account);
  await enterCode(page, validCode === "000000" ? "999999" : "000000");
  await expect(page.locator("main").getByRole("alert")).toContainText("Code incorrect");
});

test("application et courriel : choisir le courriel et se connecter", async ({ page, accounts }) => {
  const account = await accounts.create("both");
  await signIn(page, account.email, account.password);
  await expect(page.getByRole("button", { name: "Envoyer un code par courriel" })).toBeVisible();
  await accounts.captureChallenge(account);
  await page.getByRole("button", { name: "Envoyer un code par courriel" }).click();
  await expect(page.getByRole("button", { name: /Renvoyer le code dans/ })).toBeDisabled();
  await expect.poll(() => accounts.emailCode(account)).toMatch(/^\d{6}$/);
  const code = await accounts.emailCode(account);
  if (!code) throw new Error("Le code courriel n'a pas été enregistré.");
  await enterCode(page, code);
  await expect(page).toHaveURL(/\/fr\/connected$/);
});

test("courriel seul : envoi automatique et délai après rechargement", async ({ page, accounts }) => {
  const account = await accounts.create("otp");
  let sends = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/auth/two-factor/send-otp")) sends++;
  });
  await signIn(page, account.email, account.password);
  const resend = page.getByRole("button", { name: /Renvoyer le code dans/ });
  await expect(resend).toBeDisabled();
  await accounts.captureChallenge(account);
  await expect.poll(() => accounts.emailCode(account)).toMatch(/^\d{6}$/);
  expect(sends).toBe(1);
  await page.reload();
  await expect(resend).toBeDisabled();
  await page.waitForLoadState("networkidle");
  expect(sends).toBe(1);
});

test("code de récupération utilisable une seule fois : API réelle", async ({ page, accounts }) => {
  const account = await accounts.create("totp");
  const code = account.backupCodes[0];
  if (!code) throw new Error("Aucun code de récupération disponible.");
  await signIn(page, account.email, account.password);
  await expect(page.getByRole("button", { name: "Utiliser un code de récupération" })).toBeVisible();
  await accounts.captureChallenge(account);
  await page.getByRole("button", { name: "Utiliser un code de récupération" }).click();
  await page.getByLabel("Code de récupération").fill(code);
  await page.getByRole("button", { name: "Valider et se connecter" }).click();
  await expect(page).toHaveURL(/\/fr\/connected$/);
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await signIn(page, account.email, account.password);
  await expect(page.getByRole("button", { name: "Utiliser un code de récupération" })).toBeVisible();
  await accounts.captureChallenge(account);
  await page.getByRole("button", { name: "Utiliser un code de récupération" }).click();
  await page.getByLabel("Code de récupération").fill(code);
  await page.getByRole("button", { name: "Valider et se connecter" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Code incorrect");
});

test("collage d'un code entier depuis une autre case", async ({ page, accounts }) => {
  const account = await accounts.create("totp");
  await signIn(page, account.email, account.password);
  await expect(page.getByLabel("Chiffre 4 du code")).toBeVisible();
  await accounts.captureChallenge(account);
  const code = await accounts.totp(account);
  const verification = page.waitForResponse((response) =>
    response.url().endsWith("/api/auth/two-factor/verify-totp") && response.request().method() === "POST",
  );
  await page.getByLabel("Chiffre 4 du code").evaluate((input, value) => {
    const data = new DataTransfer();
    data.setData("text/plain", value);
    input.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data }));
  }, code);
  const response = await verification;
  expect(response.request().postDataJSON().code).toBe(code);
  expect(response.status()).toBe(200);
  await expect(page).toHaveURL(/\/fr\/connected$/);
});

test("tentative MFA expirée : retour à la connexion", async ({ page, accounts }) => {
  const account = await accounts.create("totp");
  await signIn(page, account.email, account.password);
  await expect(page.getByLabel("Chiffre 1 du code")).toBeVisible();
  await accounts.captureChallenge(account);
  const code = await accounts.totp(account);
  await accounts.expireChallenge(account);
  const verification = page.waitForResponse((response) =>
    response.url().endsWith("/api/auth/two-factor/verify-totp") && response.request().method() === "POST",
  );
  await enterCode(page, code);
  const response = await verification;
  expect(response.status()).toBe(401);
  expect((await response.json()).code).toBe("INVALID_TWO_FACTOR_COOKIE");
  await expect(page.locator("main").getByRole("alert")).toContainText("tentative de connexion a expiré");
  await expect(page.getByLabel("Adresse courriel")).toBeVisible();
});

test("limitation 429 à la connexion : délai réel du serveur", async ({ page, accounts }) => {
  const account = await accounts.create("none");
  await page.goto("/fr/login");
  await page.getByLabel("Adresse courriel").fill(account.email);
  await page.getByLabel("Mot de passe", { exact: true }).fill("incorrect-password");
  for (let attempt = 1; attempt <= 4; attempt++) {
    const pending = page.waitForResponse((response) =>
      response.url().endsWith("/api/auth/sign-in/email") && response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    const response = await pending;
    if (attempt < 4) {
      expect(response.status()).toBe(401);
      await expect(page.locator("main").getByRole("alert")).toContainText("mot de passe incorrect");
    } else {
      expect(response.status()).toBe(429);
      const seconds = response.headers()["x-retry-after"];
      expect(seconds).toMatch(/^\d+$/);
      expect(Number(seconds)).toBeGreaterThan(0);
      expect(Number(seconds)).toBeLessThanOrEqual(10);
      await expect(page.locator("main").getByRole("alert")).toContainText(`Réessayez dans ${seconds} secondes`);
    }
  }
});

test("limitation 429 pour le renvoi courriel : réponse réelle du serveur", async ({ page, accounts }) => {
  const account = await accounts.create("otp");
  const firstSend = page.waitForResponse((response) =>
    response.url().endsWith("/api/auth/two-factor/send-otp") && response.request().method() === "POST",
  );
  await signIn(page, account.email, account.password);
  expect((await firstSend).status()).toBe(200);
  await accounts.captureChallenge(account);
  await expect(page.getByRole("button", { name: /Renvoyer le code dans/ })).toBeDisabled();
  const secondSend = await page.evaluate(async () => {
    const response = await fetch("/api/auth/two-factor/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    return { status: response.status, retryAfter: response.headers.get("X-Retry-After") };
  });
  expect(secondSend.status).toBe(429);
  expect(secondSend.retryAfter).toMatch(/^\d+$/);
  expect(Number(secondSend.retryAfter)).toBeGreaterThan(0);
  expect(Number(secondSend.retryAfter)).toBeLessThanOrEqual(30);
});

test("code courriel expiré : API réelle", async ({ page, accounts }) => {
  const account = await accounts.create("otp");
  await signIn(page, account.email, account.password);
  await expect(page.getByRole("button", { name: /Renvoyer le code dans/ })).toBeDisabled();
  await accounts.captureChallenge(account);
  const code = await accounts.emailCode(account);
  if (!code) throw new Error("Le code courriel n'a pas été enregistré.");
  await accounts.expireEmailCode(account);
  await enterCode(page, code);
  await expect(page.locator("main").getByRole("alert")).toContainText("Code incorrect ou expiré");
});

test("ancien code courriel refusé après renvoi : API réelle", async ({ page, accounts }) => {
  test.setTimeout(90_000);
  const account = await accounts.create("otp");
  await signIn(page, account.email, account.password);
  await expect(page.getByRole("button", { name: /Renvoyer le code dans/ })).toBeDisabled();
  await accounts.captureChallenge(account);
  const oldCode = await accounts.emailCode(account);
  if (!oldCode) throw new Error("Le premier code courriel n'a pas été enregistré.");
  const resend = page.getByRole("button", { name: "Renvoyer le code", exact: true });
  await expect(resend).toBeEnabled({ timeout: 40_000 });
  await resend.click();
  await expect(page.getByRole("button", { name: /Renvoyer le code dans/ })).toBeDisabled();
  const newCode = await accounts.emailCode(account);
  if (!newCode || newCode === oldCode) throw new Error("Le nouveau code n'est pas distinct du précédent.");
  await enterCode(page, oldCode);
  await expect(page.locator("main").getByRole("alert")).toContainText("Code incorrect ou expiré");
  await test.info().attach("Ancien code refusé", {
    body: await page.screenshot(),
    contentType: "image/png",
  });
  await enterCode(page, newCode);
  await expect(page).toHaveURL(/\/fr\/connected$/);
});

test("navigation au clavier dans les cases MFA", async ({ page, accounts }) => {
  const account = await accounts.create("totp");
  await signIn(page, account.email, account.password);
  await expect(page.getByLabel("Chiffre 1 du code")).toBeVisible();
  await accounts.captureChallenge(account);
  const first = page.getByLabel("Chiffre 1 du code");
  const second = page.getByLabel("Chiffre 2 du code");
  await first.focus();
  await first.press("1");
  await expect(second).toBeFocused();
  await second.press("ArrowLeft");
  await expect(first).toBeFocused();
});

test("écran MFA en anglais", async ({ page, accounts }) => {
  const account = await accounts.create("totp");
  await page.goto("/en/login");
  await page.getByLabel("Email address").fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Confirm your identity" })).toBeVisible();
  await accounts.captureChallenge(account);
  await expect(page.getByRole("button", { name: "Use a recovery code" })).toBeVisible();
});
