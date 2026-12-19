-- 1. Add requestedQuantity as nullable first.
ALTER TABLE "StockReceiptItem"
ADD COLUMN "requestedQuantity" DECIMAL(14,3);

-- 2. Preserve existing quantities for all historical records.
UPDATE "StockReceiptItem"
SET "requestedQuantity" = "receivedQuantity";

-- 3. Make requestedQuantity required.
ALTER TABLE "StockReceiptItem"
ALTER COLUMN "requestedQuantity" SET NOT NULL;

-- 4. Actual received quantity is now optional until delivery.
ALTER TABLE "StockReceiptItem"
ALTER COLUMN "receivedQuantity" DROP NOT NULL;

-- 5. Batch number is recorded during actual receiving.
ALTER TABLE "StockReceiptItem"
ALTER COLUMN "batchNumber" DROP NOT NULL;

-- 6. Purchase price is recorded during actual receiving.
ALTER TABLE "StockReceiptItem"
ALTER COLUMN "purchasePricePerPurchaseUnit" DROP NOT NULL;