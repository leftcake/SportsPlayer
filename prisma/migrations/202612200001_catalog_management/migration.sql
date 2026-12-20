CREATE TABLE "CatalogEntry" (
  "id" TEXT PRIMARY KEY, "payload" JSONB NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "MerchantOffer" (
  "id" TEXT PRIMARY KEY, "equipmentId" TEXT NOT NULL, "platform" TEXT NOT NULL,
  "merchantName" TEXT NOT NULL, "productUrl" TEXT NOT NULL, "price" DOUBLE PRECISION,
  "priceType" TEXT NOT NULL, "shippingIncluded" TEXT NOT NULL,
  "checkedAt" TIMESTAMP(3) NOT NULL, "dataSource" TEXT NOT NULL,
  "verificationStatus" TEXT NOT NULL, "active" BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX "MerchantOffer_equipmentId_checkedAt_idx" ON "MerchantOffer"("equipmentId", "checkedAt");
CREATE TABLE "OfferPriceHistory" (
  "id" TEXT PRIMARY KEY, "offerId" TEXT NOT NULL, "price" DOUBLE PRECISION, "checkedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "OfferPriceHistory_offerId_checkedAt_idx" ON "OfferPriceHistory"("offerId", "checkedAt");
CREATE TABLE "CatalogCorrection" (
  "id" TEXT PRIMARY KEY, "equipmentId" TEXT NOT NULL, "message" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'Pending', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "CatalogAudit" (
  "id" TEXT PRIMARY KEY, "action" TEXT NOT NULL, "targetId" TEXT NOT NULL,
  "previous" JSONB, "next" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
