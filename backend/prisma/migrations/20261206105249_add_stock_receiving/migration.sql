/*
  Warnings:

  - A unique constraint covering the columns `[stockReceiptItemId]` on the table `ProductBatch` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "ReceiptStatus" AS ENUM ('DRAFT', 'POSTED');

-- DropIndex
DROP INDEX "ProductBatch_productId_batchNumber_key";

-- AlterTable
ALTER TABLE "ProductBatch" ADD COLUMN     "stockReceiptItemId" TEXT;

-- CreateTable
CREATE TABLE "StockReceipt" (
    "id" TEXT NOT NULL,
    "receiptNumber" TEXT NOT NULL,
    "supplierName" TEXT NOT NULL,
    "supplierInvoiceNumber" TEXT,
    "status" "ReceiptStatus" NOT NULL DEFAULT 'DRAFT',
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" TEXT NOT NULL,
    "postedById" TEXT,
    "postedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockReceiptItem" (
    "id" TEXT NOT NULL,
    "receiptId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "batchNumber" TEXT NOT NULL,
    "purchaseUnitId" TEXT NOT NULL,
    "receivedQuantity" DECIMAL(14,3) NOT NULL,
    "purchaseUnitConversion" DECIMAL(14,6) NOT NULL,
    "purchasePricePerPurchaseUnit" DECIMAL(12,2) NOT NULL,
    "expiryDate" DATE,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockReceiptItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockReceiptItemUnitPrice" (
    "id" TEXT NOT NULL,
    "receiptItemId" TEXT NOT NULL,
    "productUnitId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "sellingPrice" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockReceiptItemUnitPrice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StockReceipt_receiptNumber_key" ON "StockReceipt"("receiptNumber");

-- CreateIndex
CREATE INDEX "StockReceipt_status_idx" ON "StockReceipt"("status");

-- CreateIndex
CREATE INDEX "StockReceipt_receivedAt_idx" ON "StockReceipt"("receivedAt");

-- CreateIndex
CREATE INDEX "StockReceipt_createdById_idx" ON "StockReceipt"("createdById");

-- CreateIndex
CREATE INDEX "StockReceipt_postedById_idx" ON "StockReceipt"("postedById");

-- CreateIndex
CREATE INDEX "StockReceiptItem_receiptId_idx" ON "StockReceiptItem"("receiptId");

-- CreateIndex
CREATE INDEX "StockReceiptItem_productId_idx" ON "StockReceiptItem"("productId");

-- CreateIndex
CREATE INDEX "StockReceiptItem_purchaseUnitId_idx" ON "StockReceiptItem"("purchaseUnitId");

-- CreateIndex
CREATE INDEX "StockReceiptItem_batchNumber_idx" ON "StockReceiptItem"("batchNumber");

-- CreateIndex
CREATE UNIQUE INDEX "StockReceiptItem_id_productId_key" ON "StockReceiptItem"("id", "productId");

-- CreateIndex
CREATE INDEX "StockReceiptItemUnitPrice_productId_idx" ON "StockReceiptItemUnitPrice"("productId");

-- CreateIndex
CREATE INDEX "StockReceiptItemUnitPrice_productUnitId_idx" ON "StockReceiptItemUnitPrice"("productUnitId");

-- CreateIndex
CREATE UNIQUE INDEX "StockReceiptItemUnitPrice_receiptItemId_productUnitId_key" ON "StockReceiptItemUnitPrice"("receiptItemId", "productUnitId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductBatch_stockReceiptItemId_key" ON "ProductBatch"("stockReceiptItemId");

-- CreateIndex
CREATE INDEX "ProductBatch_productId_batchNumber_idx" ON "ProductBatch"("productId", "batchNumber");

-- AddForeignKey
ALTER TABLE "StockReceipt" ADD CONSTRAINT "StockReceipt_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockReceipt" ADD CONSTRAINT "StockReceipt_postedById_fkey" FOREIGN KEY ("postedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockReceiptItem" ADD CONSTRAINT "StockReceiptItem_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "StockReceipt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockReceiptItem" ADD CONSTRAINT "StockReceiptItem_purchaseUnitId_productId_fkey" FOREIGN KEY ("purchaseUnitId", "productId") REFERENCES "ProductUnit"("id", "productId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockReceiptItemUnitPrice" ADD CONSTRAINT "StockReceiptItemUnitPrice_receiptItemId_productId_fkey" FOREIGN KEY ("receiptItemId", "productId") REFERENCES "StockReceiptItem"("id", "productId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockReceiptItemUnitPrice" ADD CONSTRAINT "StockReceiptItemUnitPrice_productUnitId_productId_fkey" FOREIGN KEY ("productUnitId", "productId") REFERENCES "ProductUnit"("id", "productId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductBatch" ADD CONSTRAINT "ProductBatch_stockReceiptItemId_fkey" FOREIGN KEY ("stockReceiptItemId") REFERENCES "StockReceiptItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
