-- Add nullable category snapshot columns.
ALTER TABLE "SaleItem"
ADD COLUMN "categoryIdSnapshot" TEXT,
ADD COLUMN "categoryNameSnapshot" TEXT;

-- Backfill existing sale items.
UPDATE "SaleItem" AS si
SET
    "categoryIdSnapshot" = p."categoryId",
    "categoryNameSnapshot" = c."name"
FROM "Product" AS p
JOIN "Category" AS c
    ON c."id" = p."categoryId"
WHERE si."productId" = p."id";

-- Stop if any existing sale item could not be backfilled.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "SaleItem"
        WHERE "categoryIdSnapshot" IS NULL
           OR "categoryNameSnapshot" IS NULL
    ) THEN
        RAISE EXCEPTION
            'Some SaleItems have no matching Product or Category';
    END IF;
END $$;

-- Enforce required snapshot fields.
ALTER TABLE "SaleItem"
ALTER COLUMN "categoryIdSnapshot" SET NOT NULL,
ALTER COLUMN "categoryNameSnapshot" SET NOT NULL;