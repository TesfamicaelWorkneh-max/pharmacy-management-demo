
CREATE UNIQUE INDEX "StockMovement_one_opening_balance_per_batch_key"
ON "StockMovement" ("productBatchId")
WHERE "movementType" = 'OPENING_BALANCE';
