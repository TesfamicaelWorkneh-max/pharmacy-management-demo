/*
  Warnings:

  - You are about to drop the column `baseUnit` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `packUnit` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `unitsPerPack` on the `Product` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Product" DROP COLUMN "baseUnit",
DROP COLUMN "packUnit",
DROP COLUMN "unitsPerPack",
ADD COLUMN     "imageFileId" TEXT,
ADD COLUMN     "imageUrl" TEXT,
ALTER COLUMN "reorderLevel" SET DATA TYPE DECIMAL(14,3);

-- AlterTable
ALTER TABLE "ProductBatch" ALTER COLUMN "quantityReceived" SET DATA TYPE DECIMAL(14,3),
ALTER COLUMN "remainingQuantity" SET DATA TYPE DECIMAL(14,3);

-- CreateTable
CREATE TABLE "ProductUnit" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "abbreviation" TEXT,
    "conversionToBaseUnit" DECIMAL(14,6) NOT NULL,
    "isBaseUnit" BOOLEAN NOT NULL DEFAULT false,
    "isSellable" BOOLEAN NOT NULL DEFAULT true,
    "isPurchasable" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductUnit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BatchUnitPrice" (
    "id" TEXT NOT NULL,
    "productBatchId" TEXT NOT NULL,
    "productUnitId" TEXT NOT NULL,
    "sellingPrice" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BatchUnitPrice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProductUnit_productId_idx" ON "ProductUnit"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductUnit_productId_name_key" ON "ProductUnit"("productId", "name");

-- CreateIndex
CREATE INDEX "BatchUnitPrice_productUnitId_idx" ON "BatchUnitPrice"("productUnitId");

-- CreateIndex
CREATE UNIQUE INDEX "BatchUnitPrice_productBatchId_productUnitId_key" ON "BatchUnitPrice"("productBatchId", "productUnitId");

-- AddForeignKey
ALTER TABLE "ProductUnit" ADD CONSTRAINT "ProductUnit_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchUnitPrice" ADD CONSTRAINT "BatchUnitPrice_productBatchId_fkey" FOREIGN KEY ("productBatchId") REFERENCES "ProductBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchUnitPrice" ADD CONSTRAINT "BatchUnitPrice_productUnitId_fkey" FOREIGN KEY ("productUnitId") REFERENCES "ProductUnit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
