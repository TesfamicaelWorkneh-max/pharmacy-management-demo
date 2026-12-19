-- CreateEnum
CREATE TYPE "BatchStatusAction" AS ENUM ('QUARANTINED', 'RELEASED');

-- CreateTable
CREATE TABLE "BatchStatusHistory" (
    "id" TEXT NOT NULL,
    "productBatchId" TEXT NOT NULL,
    "action" "BatchStatusAction" NOT NULL,
    "previousStatus" "BatchStatus" NOT NULL,
    "newStatus" "BatchStatus" NOT NULL,
    "reason" TEXT NOT NULL,
    "notes" TEXT,
    "performedById" TEXT NOT NULL,
    "performedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BatchStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BatchStatusHistory_productBatchId_performedAt_idx" ON "BatchStatusHistory"("productBatchId", "performedAt");

-- CreateIndex
CREATE INDEX "BatchStatusHistory_performedById_performedAt_idx" ON "BatchStatusHistory"("performedById", "performedAt");

-- CreateIndex
CREATE INDEX "BatchStatusHistory_action_performedAt_idx" ON "BatchStatusHistory"("action", "performedAt");

-- AddForeignKey
ALTER TABLE "BatchStatusHistory" ADD CONSTRAINT "BatchStatusHistory_productBatchId_fkey" FOREIGN KEY ("productBatchId") REFERENCES "ProductBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchStatusHistory" ADD CONSTRAINT "BatchStatusHistory_performedById_fkey" FOREIGN KEY ("performedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
