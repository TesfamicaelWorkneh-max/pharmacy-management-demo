
BEGIN;

-- 1. Remove the old single-column foreign keys.
ALTER TABLE "BatchUnitPrice"
DROP CONSTRAINT "BatchUnitPrice_productBatchId_fkey";

ALTER TABLE "BatchUnitPrice"
DROP CONSTRAINT "BatchUnitPrice_productUnitId_fkey";


-- 2. Add productId as nullable temporarily.
ALTER TABLE "BatchUnitPrice"
ADD COLUMN "productId" TEXT;


-- 3. Backfill productId from the associated batch.
UPDATE "BatchUnitPrice" AS bup
SET "productId" = pb."productId"
FROM "ProductBatch" AS pb
WHERE bup."productBatchId" = pb."id";


-- 4. Verify that every batch and unit belong to the same product.
DO $$
BEGIN

  IF EXISTS (
    SELECT 1
    FROM "BatchUnitPrice" AS bup
    JOIN "ProductUnit" AS pu
      ON pu."id" = bup."productUnitId"
    WHERE pu."productId" <> bup."productId"
  ) THEN
    RAISE EXCEPTION
      'Migration stopped: A BatchUnitPrice connects a batch and unit belonging to different products.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM "BatchUnitPrice"
    WHERE "productId" IS NULL
  ) THEN
    RAISE EXCEPTION
      'Migration stopped: Some BatchUnitPrice records could not be assigned a productId.';
  END IF;

END $$;


-- 5. Make productId required after successful backfill.
ALTER TABLE "BatchUnitPrice"
ALTER COLUMN "productId" SET NOT NULL;


-- 6. Create composite unique indexes required by the foreign keys.
CREATE UNIQUE INDEX "ProductBatch_id_productId_key"
ON "ProductBatch"("id", "productId");

CREATE UNIQUE INDEX "ProductUnit_id_productId_key"
ON "ProductUnit"("id", "productId");


-- 7. Index the new productId column.
CREATE INDEX "BatchUnitPrice_productId_idx"
ON "BatchUnitPrice"("productId");


-- 8. Enforce that the batch belongs to the specified product.
ALTER TABLE "BatchUnitPrice"
ADD CONSTRAINT "BatchUnitPrice_productBatchId_productId_fkey"
FOREIGN KEY ("productBatchId", "productId")
REFERENCES "ProductBatch"("id", "productId")
ON DELETE RESTRICT
ON UPDATE CASCADE;


-- 9. Enforce that the unit belongs to the same product.
ALTER TABLE "BatchUnitPrice"
ADD CONSTRAINT "BatchUnitPrice_productUnitId_productId_fkey"
FOREIGN KEY ("productUnitId", "productId")
REFERENCES "ProductUnit"("id", "productId")
ON DELETE RESTRICT
ON UPDATE CASCADE;


COMMIT;
