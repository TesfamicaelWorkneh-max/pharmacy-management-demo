-- Add a temporary default so existing Payment records, if any,
-- receive a valid value. New application code supplies the real
-- quote fingerprint explicitly.
ALTER TABLE "Payment"
ADD COLUMN "quoteFingerprint" TEXT NOT NULL DEFAULT '';

-- Remove the default so future inserts must provide the fingerprint.
ALTER TABLE "Payment"
ALTER COLUMN "quoteFingerprint" DROP DEFAULT;

-- Preserve the custom composite foreign key:
-- Payment.saleId + Payment.salesOrderId must reference
-- the same Sale record.
-- Do not drop Payment_saleId_salesOrderId_fkey.

CREATE INDEX "Payment_quoteFingerprint_idx"
ON "Payment"("quoteFingerprint");