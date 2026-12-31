CREATE TYPE "ProductCategory" AS ENUM ('GRAIN', 'SEEDS', 'FERTILIZERS');
CREATE TYPE "ProductUnit" AS ENUM ('KG', 'QT', 'BAG');
CREATE TYPE "ProductStatus" AS ENUM ('ACTIVE', 'INACTIVE');

CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "ProductCategory" NOT NULL,
    "description" TEXT,
    "unit" "ProductUnit" NOT NULL,
    "bagWeightKg" DECIMAL(12,3),
    "minimumStock" DECIMAL(12,3) NOT NULL,
    "sellingPrice" DECIMAL(12,2) NOT NULL,
    "status" "ProductStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Product_minimumStock_nonnegative_check" CHECK ("minimumStock" >= 0),
    CONSTRAINT "Product_sellingPrice_nonnegative_check" CHECK ("sellingPrice" >= 0),
    CONSTRAINT "Product_bagWeightKg_unit_check" CHECK (
        ("unit" = 'BAG' AND "bagWeightKg" IS NOT NULL AND "bagWeightKg" > 0)
        OR ("unit" <> 'BAG' AND "bagWeightKg" IS NULL)
    )
);

CREATE TABLE "ProductPriceHistory" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "previousPrice" DECIMAL(12,2),
    "newPrice" DECIMAL(12,2) NOT NULL,
    "effectiveDate" DATE NOT NULL,
    "changedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductPriceHistory_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Product_code_key" ON "Product"("code");
CREATE INDEX "Product_name_idx" ON "Product"("name");
CREATE INDEX "Product_category_idx" ON "Product"("category");
CREATE INDEX "Product_status_idx" ON "Product"("status");
CREATE INDEX "ProductPriceHistory_productId_effectiveDate_idx"
    ON "ProductPriceHistory"("productId", "effectiveDate");
CREATE INDEX "ProductPriceHistory_changedBy_idx"
    ON "ProductPriceHistory"("changedBy");

ALTER TABLE "ProductPriceHistory"
    ADD CONSTRAINT "ProductPriceHistory_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ProductPriceHistory"
    ADD CONSTRAINT "ProductPriceHistory_changedBy_fkey"
    FOREIGN KEY ("changedBy") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
