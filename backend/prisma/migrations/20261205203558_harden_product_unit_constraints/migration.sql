-- This is an empty migration.
-- Enforce case-insensitive unit-name uniqueness per product.
CREATE UNIQUE INDEX "ProductUnit_productId_lower_name_key"
ON "ProductUnit" ("productId", LOWER(TRIM("name")));

-- A product may have at most one base unit.
CREATE UNIQUE INDEX "ProductUnit_one_base_unit_per_product_key"
ON "ProductUnit" ("productId")
WHERE "isBaseUnit" = true;
