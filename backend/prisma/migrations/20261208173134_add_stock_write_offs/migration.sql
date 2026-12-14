-- CreateEnum
CREATE TYPE "StockWriteOffStatus" AS ENUM ('DRAFT', 'POSTED');

-- CreateTable
CREATE TABLE "StockWriteOff" (
    "id" TEXT NOT NULL,
    "writeOffNumber" TEXT NOT NULL,
    "status" "StockWriteOffStatus" NOT NULL DEFAULT 'DRAFT',
    "reason" TEXT NOT NULL,
    "notes" TEXT,
    "createdById" TEXT NOT NULL,
    "postedById" TEXT,
    "postedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockWriteOff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockWriteOffItem" (
    "id" TEXT NOT NULL,
    "writeOffId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productBatchId" TEXT NOT NULL,
    "writeOffQuantity" DECIMAL(14,3) NOT NULL,
    "quantityBefore" DECIMAL(14,3),
    "quantityAfter" DECIMAL(14,3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockWriteOffItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StockWriteOff_writeOffNumber_key" ON "StockWriteOff"("writeOffNumber");

-- CreateIndex
CREATE INDEX "StockWriteOff_status_idx" ON "StockWriteOff"("status");

-- CreateIndex
CREATE INDEX "StockWriteOff_createdAt_idx" ON "StockWriteOff"("createdAt");

-- CreateIndex
CREATE INDEX "StockWriteOff_createdById_idx" ON "StockWriteOff"("createdById");

-- CreateIndex
CREATE INDEX "StockWriteOff_postedById_idx" ON "StockWriteOff"("postedById");

-- CreateIndex
CREATE INDEX "StockWriteOffItem_productId_idx" ON "StockWriteOffItem"("productId");

-- CreateIndex
CREATE INDEX "StockWriteOffItem_productBatchId_idx" ON "StockWriteOffItem"("productBatchId");

-- CreateIndex
CREATE INDEX "StockWriteOffItem_writeOffId_idx" ON "StockWriteOffItem"("writeOffId");

-- CreateIndex
CREATE UNIQUE INDEX "StockWriteOffItem_writeOffId_productBatchId_key" ON "StockWriteOffItem"("writeOffId", "productBatchId");

-- AddForeignKey
ALTER TABLE "StockWriteOff" ADD CONSTRAINT "StockWriteOff_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockWriteOff" ADD CONSTRAINT "StockWriteOff_postedById_fkey" FOREIGN KEY ("postedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockWriteOffItem" ADD CONSTRAINT "StockWriteOffItem_writeOffId_fkey" FOREIGN KEY ("writeOffId") REFERENCES "StockWriteOff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockWriteOffItem" ADD CONSTRAINT "StockWriteOffItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockWriteOffItem" ADD CONSTRAINT "StockWriteOffItem_productBatchId_productId_fkey" FOREIGN KEY ("productBatchId", "productId") REFERENCES "ProductBatch"("id", "productId") ON DELETE RESTRICT ON UPDATE CASCADE;
