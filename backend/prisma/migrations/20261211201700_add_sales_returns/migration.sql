-- CreateEnum
CREATE TYPE "SaleReturnStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ReturnDisposition" AS ENUM ('RESTOCK', 'QUARANTINE', 'WRITE_OFF');

-- CreateEnum
CREATE TYPE "ReturnItemCondition" AS ENUM ('SEALED', 'OPENED', 'DAMAGED', 'DEFECTIVE', 'EXPIRED', 'OTHER');

-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('PENDING', 'PAID');

-- Add a compound unique target so a return item can only refer to
-- an allocation belonging to the same product.
ALTER TABLE "SaleItemBatchAllocation"
ADD CONSTRAINT "SaleItemBatchAllocation_id_productId_key"
UNIQUE ("id", "productId");

-- CreateTable
CREATE TABLE "SaleReturn" (
    "id" TEXT NOT NULL,
    "returnNumber" TEXT NOT NULL,
    "saleId" TEXT NOT NULL,
    "status" "SaleReturnStatus" NOT NULL DEFAULT 'PENDING',
    "reason" TEXT NOT NULL,
    "notes" TEXT,
    "requestedById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNotes" TEXT,
    "refundAmount" DECIMAL(16,2) NOT NULL DEFAULT 0,
    "refundStatus" "RefundStatus",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SaleReturn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SaleReturnItem" (
    "id" TEXT NOT NULL,
    "returnId" TEXT NOT NULL,
    "saleItemId" TEXT NOT NULL,
    "allocationId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productBatchId" TEXT NOT NULL,
    "requestedBaseQuantity" DECIMAL(14,3) NOT NULL,
    "itemCondition" "ReturnItemCondition" NOT NULL,
    "approvedBaseQuantity" DECIMAL(14,3),
    "disposition" "ReturnDisposition",
    "refundAmount" DECIMAL(16,2),
    "costAmount" DECIMAL(16,6),
    "quantityBefore" DECIMAL(14,3),
    "quantityAfter" DECIMAL(14,3),
    "returnBatchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SaleReturnItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReturnRefund" (
    "id" TEXT NOT NULL,
    "returnId" TEXT NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "amount" DECIMAL(16,2) NOT NULL,
    "referenceNumber" TEXT,
    "notes" TEXT,
    "paidById" TEXT NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReturnRefund_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SaleReturn_returnNumber_key" ON "SaleReturn"("returnNumber");
CREATE INDEX "SaleReturn_saleId_createdAt_idx" ON "SaleReturn"("saleId", "createdAt");
CREATE INDEX "SaleReturn_status_createdAt_idx" ON "SaleReturn"("status", "createdAt");
CREATE INDEX "SaleReturn_requestedById_createdAt_idx" ON "SaleReturn"("requestedById", "createdAt");
CREATE INDEX "SaleReturn_reviewedById_reviewedAt_idx" ON "SaleReturn"("reviewedById", "reviewedAt");

CREATE UNIQUE INDEX "SaleReturnItem_returnBatchId_key" ON "SaleReturnItem"("returnBatchId");
CREATE UNIQUE INDEX "SaleReturnItem_returnId_allocationId_key" ON "SaleReturnItem"("returnId", "allocationId");
CREATE INDEX "SaleReturnItem_allocationId_idx" ON "SaleReturnItem"("allocationId");
CREATE INDEX "SaleReturnItem_saleItemId_idx" ON "SaleReturnItem"("saleItemId");
CREATE INDEX "SaleReturnItem_productId_idx" ON "SaleReturnItem"("productId");
CREATE INDEX "SaleReturnItem_productBatchId_idx" ON "SaleReturnItem"("productBatchId");

CREATE INDEX "ReturnRefund_returnId_paidAt_idx" ON "ReturnRefund"("returnId", "paidAt");
CREATE INDEX "ReturnRefund_method_paidAt_idx" ON "ReturnRefund"("method", "paidAt");
CREATE INDEX "ReturnRefund_paidById_paidAt_idx" ON "ReturnRefund"("paidById", "paidAt");

-- AddForeignKey
ALTER TABLE "SaleReturn"
ADD CONSTRAINT "SaleReturn_saleId_fkey"
FOREIGN KEY ("saleId") REFERENCES "Sale"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SaleReturn"
ADD CONSTRAINT "SaleReturn_requestedById_fkey"
FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SaleReturn"
ADD CONSTRAINT "SaleReturn_reviewedById_fkey"
FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SaleReturnItem"
ADD CONSTRAINT "SaleReturnItem_returnId_fkey"
FOREIGN KEY ("returnId") REFERENCES "SaleReturn"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SaleReturnItem"
ADD CONSTRAINT "SaleReturnItem_saleItemId_productId_fkey"
FOREIGN KEY ("saleItemId", "productId") REFERENCES "SaleItem"("id", "productId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SaleReturnItem"
ADD CONSTRAINT "SaleReturnItem_allocationId_productId_fkey"
FOREIGN KEY ("allocationId", "productId") REFERENCES "SaleItemBatchAllocation"("id", "productId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SaleReturnItem"
ADD CONSTRAINT "SaleReturnItem_productBatchId_productId_fkey"
FOREIGN KEY ("productBatchId", "productId") REFERENCES "ProductBatch"("id", "productId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SaleReturnItem"
ADD CONSTRAINT "SaleReturnItem_returnBatchId_fkey"
FOREIGN KEY ("returnBatchId") REFERENCES "ProductBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ReturnRefund"
ADD CONSTRAINT "ReturnRefund_returnId_fkey"
FOREIGN KEY ("returnId") REFERENCES "SaleReturn"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ReturnRefund"
ADD CONSTRAINT "ReturnRefund_paidById_fkey"
FOREIGN KEY ("paidById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
