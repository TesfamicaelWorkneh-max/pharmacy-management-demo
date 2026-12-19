-- CreateEnum
CREATE TYPE "SupplierInvoiceStatus" AS ENUM ('OPEN', 'FINALIZED', 'VOIDED');

-- AlterTable
ALTER TABLE "StockReceipt" ADD COLUMN     "supplierInvoiceId" TEXT;

-- CreateTable
CREATE TABLE "SupplierInvoice" (
    "id" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "supplierName" TEXT NOT NULL,
    "supplierInvoiceNumber" TEXT,
    "invoiceDate" TIMESTAMP(3),
    "dueDate" TIMESTAMP(3),
    "status" "SupplierInvoiceStatus" NOT NULL DEFAULT 'OPEN',
    "productPurchaseTotal" DECIMAL(16,2) NOT NULL DEFAULT 0,
    "vatAmount" DECIMAL(16,2) NOT NULL DEFAULT 0,
    "transportationCost" DECIMAL(16,2) NOT NULL DEFAULT 0,
    "otherCharges" DECIMAL(16,2) NOT NULL DEFAULT 0,
    "discountAmount" DECIMAL(16,2) NOT NULL DEFAULT 0,
    "invoiceTotal" DECIMAL(16,2) NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierInvoicePayment" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "amount" DECIMAL(16,2) NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "referenceNumber" TEXT,
    "notes" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierInvoicePayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SupplierInvoice_invoiceNumber_key" ON "SupplierInvoice"("invoiceNumber");

-- CreateIndex
CREATE INDEX "SupplierInvoice_supplierId_status_idx" ON "SupplierInvoice"("supplierId", "status");

-- CreateIndex
CREATE INDEX "SupplierInvoice_invoiceDate_idx" ON "SupplierInvoice"("invoiceDate");

-- CreateIndex
CREATE INDEX "SupplierInvoice_dueDate_idx" ON "SupplierInvoice"("dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierInvoice_supplierId_supplierInvoiceNumber_key" ON "SupplierInvoice"("supplierId", "supplierInvoiceNumber");

-- CreateIndex
CREATE INDEX "SupplierInvoicePayment_invoiceId_paidAt_idx" ON "SupplierInvoicePayment"("invoiceId", "paidAt");

-- CreateIndex
CREATE INDEX "SupplierInvoicePayment_method_paidAt_idx" ON "SupplierInvoicePayment"("method", "paidAt");

-- CreateIndex
CREATE INDEX "SupplierInvoicePayment_recordedById_paidAt_idx" ON "SupplierInvoicePayment"("recordedById", "paidAt");

-- CreateIndex
CREATE INDEX "SupplierInvoicePayment_referenceNumber_idx" ON "SupplierInvoicePayment"("referenceNumber");

-- CreateIndex
CREATE INDEX "StockReceipt_supplierInvoiceId_idx" ON "StockReceipt"("supplierInvoiceId");

-- AddForeignKey
ALTER TABLE "SupplierInvoice" ADD CONSTRAINT "SupplierInvoice_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockReceipt" ADD CONSTRAINT "StockReceipt_supplierInvoiceId_fkey" FOREIGN KEY ("supplierInvoiceId") REFERENCES "SupplierInvoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierInvoicePayment" ADD CONSTRAINT "SupplierInvoicePayment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "SupplierInvoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierInvoicePayment" ADD CONSTRAINT "SupplierInvoicePayment_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- --------------------------------------------------
-- BACKFILL EXISTING SUPPLIER INVOICES
-- --------------------------------------------------

DO $$
DECLARE
    r RECORD;
    new_invoice_id TEXT;
BEGIN
    FOR r IN
        SELECT
            "supplierId",
            MIN("supplierName") AS "supplierName",

            NULLIF(BTRIM("supplierInvoiceNumber"), '') AS "supplierInvoiceNumber",

            CASE
                WHEN NULLIF(BTRIM("supplierInvoiceNumber"), '') IS NULL
                THEN "id"
                ELSE NULL
            END AS "receiptId",

            COALESCE(SUM("productPurchaseTotal"), 0) AS "productPurchaseTotal",
            COALESCE(SUM("vatAmount"), 0) AS "vatAmount",
            COALESCE(SUM("transportationCost"), 0) AS "transportationCost",
            COALESCE(SUM("otherCharges"), 0) AS "otherCharges",
            COALESCE(SUM("discountAmount"), 0) AS "discountAmount",
            COALESCE(SUM("invoiceTotal"), 0) AS "invoiceTotal",

            MIN("receivedAt") AS "invoiceDate",
            MIN("createdAt") AS "createdAt"

        FROM "StockReceipt"
        WHERE "supplierId" IS NOT NULL

        GROUP BY
            "supplierId",
            NULLIF(BTRIM("supplierInvoiceNumber"), ''),
            CASE
                WHEN NULLIF(BTRIM("supplierInvoiceNumber"), '') IS NULL
                THEN "id"
                ELSE NULL
            END

    LOOP

        -- Generate a new system invoice ID.
        new_invoice_id := gen_random_uuid()::TEXT;

        -- Create the supplier invoice.
        INSERT INTO "SupplierInvoice" (
            "id",
            "invoiceNumber",
            "supplierId",
            "supplierName",
            "supplierInvoiceNumber",
            "invoiceDate",
            "status",
            "productPurchaseTotal",
            "vatAmount",
            "transportationCost",
            "otherCharges",
            "discountAmount",
            "invoiceTotal",
            "createdAt",
            "updatedAt"
        )
        VALUES (
            new_invoice_id,
            'SI-' ||
                TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDD') ||
                '-' ||
                UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 12)),
            r."supplierId",
            r."supplierName",
            r."supplierInvoiceNumber",
            r."invoiceDate",
            'OPEN',
            r."productPurchaseTotal",
            r."vatAmount",
            r."transportationCost",
            r."otherCharges",
            r."discountAmount",
            r."invoiceTotal",
            COALESCE(r."createdAt", CURRENT_TIMESTAMP),
            CURRENT_TIMESTAMP
        );

        -- Link the receipt(s) to the new invoice.
        IF r."supplierInvoiceNumber" IS NULL THEN

            UPDATE "StockReceipt"
            SET "supplierInvoiceId" = new_invoice_id
            WHERE "id" = r."receiptId";

        ELSE

            UPDATE "StockReceipt"
            SET "supplierInvoiceId" = new_invoice_id
            WHERE "supplierId" = r."supplierId"
              AND NULLIF(BTRIM("supplierInvoiceNumber"), '') =
                  r."supplierInvoiceNumber";

        END IF;

    END LOOP;
END $$;


-- --------------------------------------------------
-- COPY EXISTING SUPPLIER PAYMENTS
-- --------------------------------------------------

INSERT INTO "SupplierInvoicePayment" (
    "id",
    "invoiceId",
    "amount",
    "method",
    "referenceNumber",
    "notes",
    "paidAt",
    "recordedById",
    "createdAt"
)
SELECT
    sp."id",
    sr."supplierInvoiceId",
    sp."amount",
    sp."method",
    sp."referenceNumber",
    sp."notes",
    sp."paidAt",
    sp."recordedById",
    sp."createdAt"

FROM "SupplierPayment" sp
INNER JOIN "StockReceipt" sr
    ON sr."id" = sp."receiptId"

WHERE sr."supplierInvoiceId" IS NOT NULL;
