-- One-time UGC creator sample codes ($10 deposit on one pair of slides).
CREATE TABLE IF NOT EXISTS "CreatorCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "creatorName" TEXT NOT NULL,
    "note" TEXT,
    "depositRefunded" BOOLEAN NOT NULL DEFAULT false,
    "usedAt" TIMESTAMP(3),
    "orderId" TEXT,
    "reservedStripeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CreatorCode_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CreatorCode_code_key" ON "CreatorCode"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "CreatorCode_reservedStripeId_key" ON "CreatorCode"("reservedStripeId");
CREATE INDEX IF NOT EXISTS "CreatorCode_createdAt_idx" ON "CreatorCode"("createdAt");
CREATE INDEX IF NOT EXISTS "CreatorCode_usedAt_idx" ON "CreatorCode"("usedAt");
CREATE INDEX IF NOT EXISTS "CreatorCode_orderId_idx" ON "CreatorCode"("orderId");
