-- Step 1: Add nullable categoryId column to Product
ALTER TABLE "Product" ADD COLUMN "categoryId" TEXT;

-- Step 2: Backfill existing products using the old ProductCategory enum values
UPDATE "Product" SET "categoryId" = 'cat_grain' WHERE "category" = 'GRAIN';
UPDATE "Product" SET "categoryId" = 'cat_seeds' WHERE "category" = 'SEEDS';
UPDATE "Product" SET "categoryId" = 'cat_fertilizers' WHERE "category" = 'FERTILIZERS';

-- Step 3: Make categoryId NOT NULL
ALTER TABLE "Product" ALTER COLUMN "categoryId" SET NOT NULL;

-- Step 4: Drop old category column and its index (removes dependency on enum type)
DROP INDEX IF EXISTS "Product_category_idx";
ALTER TABLE "Product" DROP COLUMN "category";

-- Step 5: Drop the old ProductCategory enum type (now safe, no column references it)
DROP TYPE IF EXISTS "ProductCategory";

-- Step 6: Create ProductCategory table (name is now free)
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

-- Step 7: Insert default categories from existing enum values
INSERT INTO "ProductCategory" ("id", "name", "description", "isActive", "createdAt", "updatedAt")
VALUES
    ('cat_grain', 'Grain', 'Cereal grains and staples', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('cat_seeds', 'Seeds', 'Planting seeds and seedlings', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('cat_fertilizers', 'Fertilizers', 'Soil fertilizers and amendments', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;

-- Step 8: Add foreign key constraint
ALTER TABLE "Product"
    ADD CONSTRAINT "Product_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "ProductCategory"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- Step 9: Add index on categoryId
CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");
