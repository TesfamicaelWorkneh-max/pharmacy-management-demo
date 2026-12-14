-- CreateTable
CREATE TABLE "ProductDemandRequest" (
    "id" TEXT NOT NULL,
    "productName" VARCHAR(150) NOT NULL,
    "strength" VARCHAR(80),
    "dosageForm" VARCHAR(80),
    "brandName" VARCHAR(120),
    "normalizedKey" VARCHAR(512) NOT NULL,
    "requestedQuantity" DECIMAL(14,3),
    "quantityUnit" VARCHAR(40),
    "notes" VARCHAR(500),
    "requestedById" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductDemandRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProductDemandRequest_requestedAt_idx" ON "ProductDemandRequest"("requestedAt");

-- CreateIndex
CREATE INDEX "ProductDemandRequest_normalizedKey_requestedAt_idx" ON "ProductDemandRequest"("normalizedKey", "requestedAt");

-- CreateIndex
CREATE INDEX "ProductDemandRequest_requestedById_requestedAt_idx" ON "ProductDemandRequest"("requestedById", "requestedAt");

-- AddForeignKey
ALTER TABLE "ProductDemandRequest" ADD CONSTRAINT "ProductDemandRequest_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
