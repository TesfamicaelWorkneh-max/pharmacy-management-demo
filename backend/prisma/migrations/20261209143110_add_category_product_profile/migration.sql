-- CreateEnum
CREATE TYPE "ProductProfile" AS ENUM (
    'MEDICINE',
    'COSMETIC',
    'GENERAL'
);

-- Add product profile to categories
ALTER TABLE "Category"
ADD COLUMN "productProfile" "ProductProfile"
NOT NULL DEFAULT 'GENERAL';

-- Category indexes
CREATE INDEX "Category_productProfile_idx"
ON "Category"("productProfile");

CREATE INDEX "Category_isActive_idx"
ON "Category"("isActive");

-- Subcategory indexes
CREATE INDEX "Subcategory_isActive_idx"
ON "Subcategory"("isActive");