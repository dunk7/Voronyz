import { prisma } from "@/lib/prisma";

let ensurePromise: Promise<void> | null = null;

const CREATE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS "Review" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "rating" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "ipHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
)
`;

const CREATE_INDEXES_SQL = [
  `CREATE INDEX IF NOT EXISTS "Review_createdAt_idx" ON "Review"("createdAt")`,
  `CREATE INDEX IF NOT EXISTS "Review_status_createdAt_idx" ON "Review"("status", "createdAt")`,
  `CREATE INDEX IF NOT EXISTS "Review_ipHash_createdAt_idx" ON "Review"("ipHash", "createdAt")`,
];

/**
 * Ensures Review exists at runtime.
 * Needed when GitHub Actions migrate secrets are missing but Netlify has DATABASE_URL.
 */
export async function ensureReviewTable(): Promise<void> {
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
            AND table_name = 'Review'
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
