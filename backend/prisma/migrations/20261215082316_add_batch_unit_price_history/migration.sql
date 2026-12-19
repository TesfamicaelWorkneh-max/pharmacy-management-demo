-- CreateTable
CREATE TABLE "BatchUnitPriceChange" (
    "id" TEXT NOT NULL,
    "productBatchId" TEXT NOT NULL,
    "productUnitId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "oldSellingPrice" DECIMAL(12,2) NOT NULL,
    "newSellingPrice" DECIMAL(12,2) NOT NULL,
    "reason" TEXT,
    "changedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BatchUnitPriceChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BatchUnitPriceChange_productBatchId_createdAt_idx" ON "BatchUnitPriceChange"("productBatchId", "createdAt");

-- CreateIndex
CREATE INDEX "BatchUnitPriceChange_productUnitId_createdAt_idx" ON "BatchUnitPriceChange"("productUnitId", "createdAt");

-- CreateIndex
CREATE INDEX "BatchUnitPriceChange_changedById_createdAt_idx" ON "BatchUnitPriceChange"("changedById", "createdAt");

-- AddForeignKey
ALTER TABLE "BatchUnitPriceChange" ADD CONSTRAINT "BatchUnitPriceChange_productBatchId_productId_fkey" FOREIGN KEY ("productBatchId", "productId") REFERENCES "ProductBatch"("id", "productId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchUnitPriceChange" ADD CONSTRAINT "BatchUnitPriceChange_productUnitId_productId_fkey" FOREIGN KEY ("productUnitId", "productId") REFERENCES "ProductUnit"("id", "productId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchUnitPriceChange" ADD CONSTRAINT "BatchUnitPriceChange_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
