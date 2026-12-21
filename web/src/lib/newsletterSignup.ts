import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

export const DROP_ALERT_DISCOUNT_CODE = "drop10";

let ensurePromise: Promise<void> | null = null;

const CREATE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS "NewsletterSignup" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'drop-alerts',
    "ipHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NewsletterSignup_pkey" PRIMARY KEY ("id")
)
`;

const CREATE_INDEXES_SQL = [
  `CREATE UNIQUE INDEX IF NOT EXISTS "NewsletterSignup_email_key" ON "NewsletterSignup"("email")`,
  `CREATE INDEX IF NOT EXISTS "NewsletterSignup_createdAt_idx" ON "NewsletterSignup"("createdAt")`,
  `CREATE INDEX IF NOT EXISTS "NewsletterSignup_ipHash_createdAt_idx" ON "NewsletterSignup"("ipHash", "createdAt")`,
];

export async function ensureNewsletterSignupTable(): Promise<void> {
  if (!process.env.DATABASE_URL?.trim()) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!ensurePromise) {
    ensurePromise = (async () => {
      const rows = await prisma.$queryRaw<Array<{ exists: boolean }>>`
        SELECT EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name = 'NewsletterSignup'
        ) AS "exists"
      `;

      if (rows[0]?.exists) return;

      await prisma.$executeRawUnsafe(CREATE_TABLE_SQL);
      for (const sql of CREATE_INDEXES_SQL) {
        await prisma.$executeRawUnsafe(sql);
      }
    })().catch((err) => {
      ensurePromise = null;
      throw err;
    });
  }

  await ensurePromise;
}

export function normalizeNewsletterEmail(email: string | null | undefined): string | null {
  const value = (email || "").trim().toLowerCase();
  if (!value) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return null;
  if (value.length > 254) return null;
  return value;
}

export function hashNewsletterIp(ip: string | null | undefined): string | null {
  const value = (ip || "").trim();
  if (!value || value === "unknown") return null;
  const salt =
    process.env.UPLOAD_IP_SALT?.trim() ||
    process.env.ORDERS_ADMIN_PASSWORD?.trim() ||
    "voronyz-newsletter-dev-salt";
  return createHash("sha256").update(`voronyz-newsletter:${salt}:${value}`).digest("hex").slice(0, 32);
}

export type SaveNewsletterResult =
  | { ok: true; id: string; created: boolean; code: string }
  | { ok: false; error: string };

export async function saveNewsletterSignup(input: {
  email: string;
  source?: string;
  ipHash?: string | null;
}): Promise<SaveNewsletterResult> {
  const email = normalizeNewsletterEmail(input.email);
  if (!email) return { ok: false, error: "Enter a valid email." };

  await ensureNewsletterSignupTable();

  const existing = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT "id" FROM "NewsletterSignup" WHERE "email" = ${email} LIMIT 1
  `;
  if (existing[0]?.id) {
    return {
      ok: true,
      id: existing[0].id,
      created: false,
      code: DROP_ALERT_DISCOUNT_CODE.toUpperCase(),
    };
  }

  const id = `nws_${randomBytes(12).toString("hex")}`;
  const source = (input.source || "drop-alerts").trim().slice(0, 64) || "drop-alerts";
  const ipHash = input.ipHash ?? null;

  await prisma.$executeRaw`
    INSERT INTO "NewsletterSignup" ("id", "email", "source", "ipHash", "createdAt")
    VALUES (${id}, ${email}, ${source}, ${ipHash}, CURRENT_TIMESTAMP)
  `;

  return {
    ok: true,
    id,
    created: true,
    code: DROP_ALERT_DISCOUNT_CODE.toUpperCase(),
  };
}

export async function countRecentNewsletterSignups(
  ipHash: string,
  since: Date,
): Promise<number> {
  await ensureNewsletterSignupTable();
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS "count"
    FROM "NewsletterSignup"
    WHERE "ipHash" = ${ipHash}
      AND "createdAt" >= ${since}
  `;
  return Number(rows[0]?.count ?? 0);
}
