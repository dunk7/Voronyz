-- Idempotency ledger for marketplace order ingest (Etsy, eBay, Amazon, …).
CREATE TABLE IF NOT EXISTS "MarketplaceOrderKey" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "externalOrderId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MarketplaceOrderKey_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "MarketplaceOrderKey_source_externalOrderId_key"
  ON "MarketplaceOrderKey"("source", "externalOrderId");

CREATE INDEX IF NOT EXISTS "MarketplaceOrderKey_orderId_idx"
  ON "MarketplaceOrderKey"("orderId");
