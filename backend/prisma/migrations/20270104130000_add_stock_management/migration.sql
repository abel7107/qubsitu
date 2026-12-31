CREATE TYPE "StockMovementType" AS ENUM (
    'STOCK_IN',
    'STOCK_OUT',
    'ADJUSTMENT_IN',
    'ADJUSTMENT_OUT'
);
CREATE TYPE "StockAdjustmentDirection" AS ENUM ('INCREASE', 'DECREASE');
CREATE TYPE "StockAdjustmentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE "StockBalance" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "weightedAverageCost" DECIMAL(14,6) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockBalance_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "StockBalance_quantity_nonnegative_check" CHECK ("quantity" >= 0),
    CONSTRAINT "StockBalance_wac_nonnegative_check" CHECK ("weightedAverageCost" >= 0)
);

CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productCode" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "type" "StockMovementType" NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL,
    "unit" "ProductUnit" NOT NULL,
    "unitCost" DECIMAL(14,6) NOT NULL,
    "totalCost" DECIMAL(18,2) NOT NULL,
    "balanceAfter" DECIMAL(14,3) NOT NULL,
    "source" TEXT,
    "sourceReference" TEXT,
    "reason" TEXT,
    "adjustmentId" TEXT,
    "recordedByEmployeeId" TEXT NOT NULL,
    "movementDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "StockMovement_quantity_positive_check" CHECK ("quantity" > 0),
    CONSTRAINT "StockMovement_unitCost_nonnegative_check" CHECK ("unitCost" >= 0),
    CONSTRAINT "StockMovement_totalCost_nonnegative_check" CHECK ("totalCost" >= 0),
    CONSTRAINT "StockMovement_balanceAfter_nonnegative_check" CHECK ("balanceAfter" >= 0)
);

CREATE TABLE "StockAdjustment" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productCode" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "direction" "StockAdjustmentDirection" NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL,
    "unit" "ProductUnit" NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "StockAdjustmentStatus" NOT NULL DEFAULT 'PENDING',
    "requestedByEmployeeId" TEXT NOT NULL,
    "decidedByEmployeeId" TEXT,
    "rejectionReason" TEXT,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockAdjustment_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "StockAdjustment_quantity_positive_check" CHECK ("quantity" > 0),
    CONSTRAINT "StockAdjustment_decision_fields_check" CHECK (
        ("status" = 'PENDING' AND "decidedByEmployeeId" IS NULL AND "decidedAt" IS NULL AND "rejectionReason" IS NULL)
        OR ("status" = 'APPROVED' AND "decidedByEmployeeId" IS NOT NULL AND "decidedAt" IS NOT NULL AND "rejectionReason" IS NULL)
        OR ("status" = 'REJECTED' AND "decidedByEmployeeId" IS NOT NULL AND "decidedAt" IS NOT NULL AND "rejectionReason" IS NOT NULL)
    )
);

CREATE UNIQUE INDEX "StockBalance_productId_key" ON "StockBalance"("productId");
CREATE INDEX "StockBalance_quantity_idx" ON "StockBalance"("quantity");
CREATE UNIQUE INDEX "StockMovement_reference_key" ON "StockMovement"("reference");
CREATE UNIQUE INDEX "StockMovement_idempotencyKey_key" ON "StockMovement"("idempotencyKey");
CREATE UNIQUE INDEX "StockMovement_adjustmentId_key" ON "StockMovement"("adjustmentId");
CREATE INDEX "StockMovement_productId_movementDate_id_idx"
    ON "StockMovement"("productId", "movementDate", "id");
CREATE INDEX "StockMovement_type_movementDate_idx" ON "StockMovement"("type", "movementDate");
CREATE INDEX "StockMovement_recordedByEmployeeId_idx" ON "StockMovement"("recordedByEmployeeId");
CREATE UNIQUE INDEX "StockAdjustment_reference_key" ON "StockAdjustment"("reference");
CREATE UNIQUE INDEX "StockAdjustment_idempotencyKey_key" ON "StockAdjustment"("idempotencyKey");
CREATE INDEX "StockAdjustment_productId_requestedAt_idx"
    ON "StockAdjustment"("productId", "requestedAt");
CREATE INDEX "StockAdjustment_status_requestedAt_idx"
    ON "StockAdjustment"("status", "requestedAt");
CREATE INDEX "StockAdjustment_requestedByEmployeeId_idx"
    ON "StockAdjustment"("requestedByEmployeeId");
CREATE INDEX "StockAdjustment_decidedByEmployeeId_idx"
    ON "StockAdjustment"("decidedByEmployeeId");

ALTER TABLE "StockBalance"
    ADD CONSTRAINT "StockBalance_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StockMovement"
    ADD CONSTRAINT "StockMovement_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockMovement"
    ADD CONSTRAINT "StockMovement_recordedByEmployeeId_fkey"
    FOREIGN KEY ("recordedByEmployeeId") REFERENCES "Employee"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockMovement"
    ADD CONSTRAINT "StockMovement_adjustmentId_fkey"
    FOREIGN KEY ("adjustmentId") REFERENCES "StockAdjustment"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StockAdjustment"
    ADD CONSTRAINT "StockAdjustment_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockAdjustment"
    ADD CONSTRAINT "StockAdjustment_requestedByEmployeeId_fkey"
    FOREIGN KEY ("requestedByEmployeeId") REFERENCES "Employee"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockAdjustment"
    ADD CONSTRAINT "StockAdjustment_decidedByEmployeeId_fkey"
    FOREIGN KEY ("decidedByEmployeeId") REFERENCES "Employee"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
