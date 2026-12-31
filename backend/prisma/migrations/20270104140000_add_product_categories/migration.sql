-- Create ProductCategory model table
CREATE TABLE "ProductCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProductCategory_name_key" ON "ProductCategory"("name");
CREATE INDEX "ProductCategory_isActive_idx" ON "ProductCategory"("isActive");

-- Insert default categories from existing ProductCategory enum values
INSERT INTO "ProductCategory" ("id", "name", "description", "isActive", "createdAt", "updatedAt")
VALUES
    ('cat_grain', 'Grain', 'Cereal grains and staples', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('cat_seeds', 'Seeds', 'Planting seeds and seedlings', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('cat_fertilizers', 'Fertilizers', 'Soil fertilizers and amendments', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;

-- Add nullable categoryId column to Product
ALTER TABLE "Product" ADD COLUMN "categoryId" TEXT;

-- Backfill existing products: map old enum values to new category records
UPDATE "Product" SET "categoryId" = 'cat_grain' WHERE "category" = 'GRAIN';
UPDATE "Product" SET "categoryId" = 'cat_seeds' WHERE "category" = 'SEEDS';
UPDATE "Product" SET "categoryId" = 'cat_fertilizers' WHERE "category" = 'FERTILIZERS';

-- Make categoryId NOT NULL
ALTER TABLE "Product" ALTER COLUMN "categoryId" SET NOT NULL;

-- Drop old category column and its index
DROP INDEX "Product_category_idx";
ALTER TABLE "Product" DROP COLUMN "category";

-- Add foreign key constraint
ALTER TABLE "Product"
    ADD CONSTRAINT "Product_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "ProductCategory"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- Add index on categoryId
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");

-- Drop the old ProductCategory enum type
DROP TYPE "ProductCategory";
