-- DropForeignKey
ALTER TABLE "SaleItem" DROP CONSTRAINT "SaleItem_productUnitId_productId_fkey";

-- CreateIndex
CREATE INDEX "SaleItem_categoryIdSnapshot_idx" ON "SaleItem"("categoryIdSnapshot");

-- AddForeignKey
ALTER TABLE "SaleItem" ADD CONSTRAINT "SaleItem_productUnitId_fkey" FOREIGN KEY ("productUnitId") REFERENCES "ProductUnit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
