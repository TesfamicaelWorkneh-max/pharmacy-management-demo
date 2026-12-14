
-- --------------------------------------------------
-- 1. CREATE PROFILE-SPECIFIC DETAIL TABLES
-- --------------------------------------------------

CREATE TABLE "MedicineDetails" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "genericName" TEXT,
    "strength" TEXT,
    "dosageForm" TEXT,
    "requiresPrescription" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MedicineDetails_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CosmeticDetails" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productType" TEXT,
    "skinType" TEXT,
    "hairType" TEXT,
    "ingredients" TEXT,
    "shade" TEXT,
    "netContent" DECIMAL(14,3),
    "netContentUnit" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CosmeticDetails_pkey" PRIMARY KEY ("id")
);

-- --------------------------------------------------
-- 2. ADD CATEGORY ID AS NULLABLE TEMPORARILY
-- --------------------------------------------------

ALTER TABLE "Product"
ADD COLUMN "categoryId" TEXT;

-- --------------------------------------------------
-- 3. BACKFILL CATEGORY ID FROM EXISTING SUBCATEGORIES
-- --------------------------------------------------

UPDATE "Product" AS p
SET "categoryId" = s."categoryId"
FROM "Subcategory" AS s
WHERE p."subcategoryId" = s."id";

-- Stop migration if any product could not be assigned
-- to an existing category.

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "Product"
        WHERE "categoryId" IS NULL
    ) THEN
        RAISE EXCEPTION
            'Migration stopped: one or more products could not be assigned to a category through their subcategory.';
    END IF;
END $$;
-- --------------------------------------------------
-- VERIFY EXISTING PRODUCTS ARE MEDICINES
-- --------------------------------------------------

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "Product" AS p
        INNER JOIN "Category" AS c
            ON c."id" = p."categoryId"
        WHERE c."productProfile" <> 'MEDICINE'::"ProductProfile"
    ) THEN
        RAISE EXCEPTION
            'Migration stopped: existing products include categories that are not MEDICINE.';
    END IF;
END $$;
-- --------------------------------------------------
-- 4. COPY EXISTING MEDICINE DETAILS
-- --------------------------------------------------

INSERT INTO "MedicineDetails" (
    "id",
    "productId",
    "genericName",
    "strength",
    "dosageForm",
    "requiresPrescription",
    "createdAt",
    "updatedAt"
)
SELECT
    p."id",
    p."id",
    p."genericName",
    p."strength",
    p."dosageForm",
    p."requiresPrescription",
    p."createdAt",
    p."updatedAt"
FROM "Product" AS p;

-- --------------------------------------------------
-- 5. MAKE CATEGORY ID REQUIRED
-- --------------------------------------------------

ALTER TABLE "Product"
ALTER COLUMN "categoryId" SET NOT NULL;

-- Subcategory is now optional.
ALTER TABLE "Product"
ALTER COLUMN "subcategoryId" DROP NOT NULL;

-- --------------------------------------------------
-- 6. REMOVE OLD MEDICINE FIELDS FROM PRODUCT
-- --------------------------------------------------

DROP INDEX "Product_genericName_idx";

ALTER TABLE "Product"
DROP COLUMN "dosageForm",
DROP COLUMN "genericName",
DROP COLUMN "requiresPrescription",
DROP COLUMN "strength";

-- --------------------------------------------------
-- 7. CREATE INDEXES
-- --------------------------------------------------

CREATE UNIQUE INDEX "MedicineDetails_productId_key"
ON "MedicineDetails"("productId");

CREATE INDEX "MedicineDetails_genericName_idx"
ON "MedicineDetails"("genericName");

CREATE UNIQUE INDEX "CosmeticDetails_productId_key"
ON "CosmeticDetails"("productId");

CREATE INDEX "Product_categoryId_idx"
ON "Product"("categoryId");

-- --------------------------------------------------
-- 8. ADD FOREIGN KEYS
-- --------------------------------------------------

ALTER TABLE "Product"
ADD CONSTRAINT "Product_categoryId_fkey"
FOREIGN KEY ("categoryId")
REFERENCES "Category"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "MedicineDetails"
ADD CONSTRAINT "MedicineDetails_productId_fkey"
FOREIGN KEY ("productId")
REFERENCES "Product"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "CosmeticDetails"
ADD CONSTRAINT "CosmeticDetails_productId_fkey"
FOREIGN KEY ("productId")
REFERENCES "Product"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;
