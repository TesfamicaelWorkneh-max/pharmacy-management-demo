-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "failedById" TEXT,
ADD COLUMN     "failedReason" TEXT;

-- CreateIndex
CREATE INDEX "Payment_failedById_failedAt_idx" ON "Payment"("failedById", "failedAt");

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_failedById_fkey" FOREIGN KEY ("failedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
