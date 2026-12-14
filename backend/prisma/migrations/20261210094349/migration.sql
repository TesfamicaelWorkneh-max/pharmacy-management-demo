-- This migration duplicates a constraint drop performed by
-- 20261210094036. IF EXISTS makes the operation safe during
-- shadow database replay.
ALTER TABLE "Payment"
DROP CONSTRAINT IF EXISTS "Payment_saleId_salesOrderId_fkey";