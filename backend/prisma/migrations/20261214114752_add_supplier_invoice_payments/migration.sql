
-- --------------------------------------------------
-- CREATE SUPPLIER TABLE
-- --------------------------------------------------

CREATE TABLE "Supplier" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "contactName" TEXT,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Supplier_name_key"
ON "Supplier"("name");

CREATE INDEX "Supplier_isActive_idx"
ON "Supplier"("isActive");


-- --------------------------------------------------
-- ADD INVOICE FINANCIAL FIELDS TO STOCK RECEIPTS
-- --------------------------------------------------

ALTER TABLE "StockReceipt"
ADD COLUMN "supplierId" TEXT,
ADD COLUMN "productPurchaseTotal" DECIMAL(16,2) NOT NULL DEFAULT 0,
ADD COLUMN "vatAmount" DECIMAL(16,2) NOT NULL DEFAULT 0,
ADD COLUMN "transportationCost" DECIMAL(16,2) NOT NULL DEFAULT 0,
ADD COLUMN "otherCharges" DECIMAL(16,2) NOT NULL DEFAULT 0,
ADD COLUMN "discountAmount" DECIMAL(16,2) NOT NULL DEFAULT 0,
ADD COLUMN "invoiceTotal" DECIMAL(16,2) NOT NULL DEFAULT 0;


-- --------------------------------------------------
-- MIGRATE EXISTING SUPPLIER NAMES
-- --------------------------------------------------

-- Create one supplier for each distinct non-empty
-- trimmed historical supplier name.

INSERT INTO "Supplier" (
    "id",
    "name",
    "isActive",
    "createdAt",
    "updatedAt"
)
SELECT
    gen_random_uuid()::text,
    BTRIM("supplierName"),
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "StockReceipt"
WHERE BTRIM("supplierName") <> ''
GROUP BY BTRIM("supplierName")
ON CONFLICT ("name") DO NOTHING;


-- Link historical receipts without changing their
-- original supplierName snapshot.

UPDATE "StockReceipt" AS receipt
SET "supplierId" = supplier."id"
FROM "Supplier" AS supplier
WHERE BTRIM(receipt."supplierName") = supplier."name";


-- --------------------------------------------------
-- BACKFILL HISTORICAL PRODUCT PURCHASE TOTALS
-- --------------------------------------------------

-- Each receipt line is rounded to two decimal places
-- before summing the invoice's product purchase total.

UPDATE "StockReceipt" AS receipt
SET
    "productPurchaseTotal" = totals.product_total,
    "invoiceTotal" = totals.product_total
FROM (
    SELECT
        item."receiptId",
        COALESCE(
            SUM(
                ROUND(
                    item."receivedQuantity" *
                    item."purchasePricePerPurchaseUnit",
                    2
                )
            ),
            0
        )::DECIMAL(16,2) AS product_total
    FROM "StockReceiptItem" AS item
    GROUP BY item."receiptId"
) AS totals
WHERE receipt."id" = totals."receiptId";


-- Receipts with no items remain at zero.
UPDATE "StockReceipt"
SET
    "productPurchaseTotal" = 0,
    "invoiceTotal" = 0
WHERE "id" NOT IN (
    SELECT DISTINCT "receiptId"
    FROM "StockReceiptItem"
);


-- --------------------------------------------------
-- CREATE SUPPLIER PAYMENT TABLE
-- --------------------------------------------------

CREATE TABLE "SupplierPayment" (
    "id" TEXT NOT NULL,
    "receiptId" TEXT NOT NULL,
    "amount" DECIMAL(16,2) NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "referenceNumber" TEXT,
    "notes" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierPayment_pkey" PRIMARY KEY ("id")
);


-- --------------------------------------------------
-- FOREIGN KEYS
-- --------------------------------------------------

ALTER TABLE "StockReceipt"
ADD CONSTRAINT "StockReceipt_supplierId_fkey"
FOREIGN KEY ("supplierId")
REFERENCES "Supplier"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "SupplierPayment"
ADD CONSTRAINT "SupplierPayment_receiptId_fkey"
FOREIGN KEY ("receiptId")
REFERENCES "StockReceipt"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "SupplierPayment"
ADD CONSTRAINT "SupplierPayment_recordedById_fkey"
FOREIGN KEY ("recordedById")
REFERENCES "User"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;


-- --------------------------------------------------
-- INDEXES
-- --------------------------------------------------

CREATE INDEX "StockReceipt_supplierId_receivedAt_idx"
ON "StockReceipt"("supplierId", "receivedAt");

CREATE INDEX "SupplierPayment_receiptId_paidAt_idx"
ON "SupplierPayment"("receiptId", "paidAt");

CREATE INDEX "SupplierPayment_method_paidAt_idx"
ON "SupplierPayment"("method", "paidAt");

CREATE INDEX "SupplierPayment_recordedById_paidAt_idx"
ON "SupplierPayment"("recordedById", "paidAt");

CREATE INDEX "SupplierPayment_referenceNumber_idx"
ON "SupplierPayment"("referenceNumber");


-- --------------------------------------------------
-- FINANCIAL INTEGRITY CHECKS
-- --------------------------------------------------

ALTER TABLE "StockReceipt"
ADD CONSTRAINT "StockReceipt_nonnegative_financials_check"
CHECK (
    "productPurchaseTotal" >= 0
    AND "vatAmount" >= 0
    AND "transportationCost" >= 0
    AND "otherCharges" >= 0
    AND "discountAmount" >= 0
    AND "invoiceTotal" >= 0
);

ALTER TABLE "SupplierPayment"
ADD CONSTRAINT "SupplierPayment_amount_positive_check"
CHECK ("amount" > 0);
