/*
  Warnings:

  - A unique constraint covering the columns `[id,salesOrderId]` on the table `Sale` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "StockMovementReferenceType" ADD VALUE 'SALE_ITEM_BATCH_ALLOCATION';

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "voidReason" TEXT,
ADD COLUMN     "voidedById" TEXT;

-- CreateIndex
CREATE INDEX "Payment_voidedById_voidedAt_idx" ON "Payment"("voidedById", "voidedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Sale_id_salesOrderId_key" ON "Sale"("id", "salesOrderId");

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_voidedById_fkey" FOREIGN KEY ("voidedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Payment"
ADD CONSTRAINT "Payment_saleId_salesOrderId_fkey"
FOREIGN KEY ("saleId", "salesOrderId")
REFERENCES "Sale" ("id", "salesOrderId")
ON DELETE RESTRICT
ON UPDATE CASCADE;