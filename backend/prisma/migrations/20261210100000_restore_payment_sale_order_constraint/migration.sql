ALTER TABLE "Payment"
ADD CONSTRAINT "Payment_saleId_salesOrderId_fkey"
FOREIGN KEY ("saleId", "salesOrderId")
REFERENCES "Sale" ("id", "salesOrderId")
ON DELETE RESTRICT
ON UPDATE CASCADE;
