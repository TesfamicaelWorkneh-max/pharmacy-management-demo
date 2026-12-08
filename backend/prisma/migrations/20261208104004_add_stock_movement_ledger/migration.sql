
-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM (
    'STOCK_RECEIVED',
    'OPENING_BALANCE',
    'SALE',
    'SALE_RETURN',
    'ADJUSTMENT_IN',
    'ADJUSTMENT_OUT',
    'WRITE_OFF'
);

-- CreateEnum
CREATE TYPE "StockMovementReferenceType" AS ENUM (
    'STOCK_RECEIPT_ITEM',
    'OPENING_BALANCE',
    'SALE_ITEM',
    'SALE_RETURN_ITEM',
    'STOCK_ADJUSTMENT',
    'STOCK_WRITE_OFF'
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productBatchId" TEXT NOT NULL,
    "movementType" "StockMovementType" NOT NULL,
    "quantityDelta" DECIMAL(14,3) NOT NULL,
    "quantityBefore" DECIMAL(14,3) NOT NULL,
    "quantityAfter" DECIMAL(14,3) NOT NULL,
    "unitCostSnapshot" DECIMAL(16,6),
    "referenceType" "StockMovementReferenceType",
    "referenceId" TEXT,
    "reason" TEXT,
    "notes" TEXT,
    "createdById" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StockMovement_productId_createdAt_idx"
ON "StockMovement"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "StockMovement_productBatchId_createdAt_idx"
ON "StockMovement"("productBatchId", "createdAt");

-- CreateIndex
CREATE INDEX "StockMovement_movementType_createdAt_idx"
ON "StockMovement"("movementType", "createdAt");

-- CreateIndex
CREATE INDEX "StockMovement_referenceType_referenceId_idx"
ON "StockMovement"("referenceType", "referenceId");

-- CreateIndex
CREATE INDEX "StockMovement_createdById_idx"
ON "StockMovement"("createdById");

-- AddForeignKey
ALTER TABLE "StockMovement"
ADD CONSTRAINT "StockMovement_productId_fkey"
FOREIGN KEY ("productId")
REFERENCES "Product"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement"
ADD CONSTRAINT "StockMovement_productBatchId_productId_fkey"
FOREIGN KEY ("productBatchId", "productId")
REFERENCES "ProductBatch"("id", "productId")
ON DELETE RESTRICT
ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement"
ADD CONSTRAINT "StockMovement_createdById_fkey"
FOREIGN KEY ("createdById")
REFERENCES "User"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

-- --------------------------------------------------
-- STOCK MOVEMENT INTEGRITY CONSTRAINTS
-- --------------------------------------------------

-- A movement must change stock.
ALTER TABLE "StockMovement"
ADD CONSTRAINT "StockMovement_quantityDelta_nonzero_check"
CHECK ("quantityDelta" <> 0);

-- Stock before movement cannot be negative.
ALTER TABLE "StockMovement"
ADD CONSTRAINT "StockMovement_quantityBefore_nonnegative_check"
CHECK ("quantityBefore" >= 0);

-- Stock after movement cannot be negative.
ALTER TABLE "StockMovement"
ADD CONSTRAINT "StockMovement_quantityAfter_nonnegative_check"
CHECK ("quantityAfter" >= 0);

-- Before quantity + movement delta must equal after quantity.
ALTER TABLE "StockMovement"
ADD CONSTRAINT "StockMovement_quantity_balance_check"
CHECK (
    "quantityAfter" = "quantityBefore" + "quantityDelta"
);

-- Incoming movements must be positive.
-- Outgoing movements must be negative.
ALTER TABLE "StockMovement"
ADD CONSTRAINT "StockMovement_movementType_sign_check"
CHECK (
    (
        "movementType" IN (
            'STOCK_RECEIVED',
            'OPENING_BALANCE',
            'SALE_RETURN',
            'ADJUSTMENT_IN'
        )
        AND "quantityDelta" > 0
    )
    OR
    (
        "movementType" IN (
            'SALE',
            'ADJUSTMENT_OUT',
            'WRITE_OFF'
        )
        AND "quantityDelta" < 0
    )
);

-- Historical unit cost cannot be negative.
ALTER TABLE "StockMovement"
ADD CONSTRAINT "StockMovement_unitCostSnapshot_nonnegative_check"
CHECK (
    "unitCostSnapshot" IS NULL
    OR "unitCostSnapshot" >= 0
);

-- Reference type and reference ID must be supplied together.
ALTER TABLE "StockMovement"
ADD CONSTRAINT "StockMovement_reference_pair_check"
CHECK (
    (
        "referenceType" IS NULL
        AND "referenceId" IS NULL
    )
    OR
    (
        "referenceType" IS NOT NULL
        AND "referenceId" IS NOT NULL
    )
);
