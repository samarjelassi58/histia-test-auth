import { randomBytes, randomUUID } from "node:crypto";
import { createOTP } from "@better-auth/utils/otp";
import { symmetricDecrypt } from "better-auth/crypto";
import { test as base, expect } from "@playwright/test";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const password = "Playwright-Test-2026";
type Method = "none" | "totp" | "otp" | "both";
type Account = { email: string; password: string; id: string; backupCodes: string[] };

type Accounts = {
  reserve: () => string;
  create: (method: Method) => Promise<Account>;
  captureChallenge: (account: Account) => Promise<void>;
  totp: (account: Account) => Promise<string>;
  emailCode: (account: Account) => Promise<string | undefined>;
  resetLink: (account: Account) => Promise<string | undefined>;
  expireResetLink: (account: Account) => Promise<void>;
  expireEmailCode: (account: Account) => Promise<void>;
  expireChallenge: (account: Account) => Promise<void>;
};

export const test = base.extend<{ accounts: Accounts }>({
  accounts: async ({}, run) => {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl || !["localhost", "127.0.0.1", "[::1]"].includes(new URL(databaseUrl).hostname)) {
      throw new Error("Les tests nécessitent une base PostgreSQL locale.");
    }

    const emails = new Set<string>();
    const challenges = new Set<string>();
    const reserve = () => {
      const email = `playwright-${randomUUID()}@example.com`;
      emails.add(email);
      return email;
    };

    try {
      await run({
      reserve,
      create: async (method) => {
        const email = reserve();
        const { headers, response } = await auth.api.signUpEmail({
          body: { email, password, name: "Playwright" },
          returnHeaders: true,
        });
        const id = response.user.id;
        let backupCodes: string[] = [];
        if (method !== "none") {
          const cookie = headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
          const factor = await auth.api.enableTwoFactor({
            body: { password },
            headers: new Headers({ cookie }),
          });
          if (!("backupCodes" in factor) || !factor.backupCodes) {
            throw new Error("La création du compte MFA n'a pas renvoyé de codes de récupération.");
          }
          backupCodes = factor.backupCodes;
          await prisma.twoFactor.updateMany({ where: { userId: id }, data: { verified: method !== "otp" } });
          await prisma.user.update({
            where: { id },
            data: { twoFactorEnabled: true, emailTwoFactorEnabled: method === "otp" || method === "both" },
          });
        }
        await prisma.session.deleteMany({ where: { userId: id } });
        return { email, password, id, backupCodes };
      },
      captureChallenge: async (account) => {
        const records = await prisma.verification.findMany({
          where: { value: account.id, identifier: { startsWith: "2fa-" } },
          select: { identifier: true },
        });
        for (const record of records) challenges.add(record.identifier);
      },
      totp: async (account) => {
        const factor = await prisma.twoFactor.findFirstOrThrow({ where: { userId: account.id } });
        const { secretConfig } = await auth.$context;
        const secret = await symmetricDecrypt({ key: secretConfig, data: factor.secret });
        return createOTP(secret).totp();
      },
      emailCode: async (account) => {
        const mail = await prisma.devMail.findFirst({
          where: { to: account.email, kind: "MFA_CODE" },
          orderBy: { createdAt: "desc" },
        });
        return mail?.content;
      },
      resetLink: async (account) => {
        const mail = await prisma.devMail.findFirst({
          where: { to: account.email, kind: "PASSWORD_RESET" },
          orderBy: { createdAt: "desc" },
        });
        return mail?.content;
      },
      expireResetLink: async (account) => {
        const result = await prisma.verification.updateMany({
          where: { value: account.id, identifier: { startsWith: "reset-password:" } },
          data: { expiresAt: new Date(0) },
        });
        if (result.count !== 1) throw new Error("Lien de réinitialisation temporaire introuvable.");
      },
      expireEmailCode: async (account) => {
        const challenge = await prisma.verification.findFirstOrThrow({
          where: { value: account.id, identifier: { startsWith: "2fa-" } },
          select: { identifier: true },
        });
        const result = await prisma.verification.updateMany({
          where: { identifier: `2fa-otp-${challenge.identifier}` },
          data: { expiresAt: new Date(0) },
        });
        if (result.count !== 1) throw new Error("Code courriel temporaire introuvable.");
      },
      expireChallenge: async (account) => {
        const challenge = await prisma.verification.findFirstOrThrow({
          where: { value: account.id, identifier: { startsWith: "2fa-" } },
          select: { identifier: true },
        });
        const result = await prisma.verification.updateMany({
          where: { identifier: { in: [challenge.identifier, `2fa-attempts-${challenge.identifier}`] } },
          data: { expiresAt: new Date(0) },
        });
        if (result.count !== 2) throw new Error("Tentative MFA temporaire introuvable.");
      },
      });
    } finally {
      try {
        const users = await prisma.user.findMany({ where: { email: { in: [...emails] } }, select: { id: true } });
        const ids = users.map((user) => user.id);
        const pending = await prisma.verification.findMany({
          where: { value: { in: ids }, identifier: { startsWith: "2fa-" } },
          select: { identifier: true },
        });
        for (const record of pending) challenges.add(record.identifier);
        const identifiers = [...challenges].flatMap((key) => [key, `2fa-attempts-${key}`, `2fa-otp-${key}`]);
        await prisma.verification.deleteMany({ where: { OR: [{ value: { in: ids } }, { identifier: { in: identifiers } }] } });
        await prisma.devMail.deleteMany({ where: { to: { in: [...emails] } } });
        await prisma.user.deleteMany({ where: { email: { in: [...emails] } } });
      } finally {
        await prisma.$disconnect();
      }
    }
  },
  extraHTTPHeaders: async ({}, run) => {
    // Keep each local browser test in its own rate-limit bucket.
    const bytes = randomBytes(2);
    await run({ "X-Forwarded-For": `198.18.${bytes[0]}.${bytes[1]}` });
  },
});

export { expect };
