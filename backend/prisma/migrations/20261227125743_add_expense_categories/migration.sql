
BEGIN;

-- 1. Remove the old index.
DROP INDEX IF EXISTS "Expense_category_expenseDate_idx";

-- 2. Add categoryId temporarily as nullable.
ALTER TABLE "Expense"
ADD COLUMN "categoryId" TEXT;

-- 3. Create the new dynamic category table under a
-- temporary name so it doesn't conflict with the old enum.
CREATE TABLE "ExpenseCategory_new" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExpenseCategory_new_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ExpenseCategory_new_name_key"
ON "ExpenseCategory_new"("name");

-- 4. Insert the existing category.
INSERT INTO "ExpenseCategory_new" (
    "id",
    "name",
    "description",
    "isActive",
    "createdAt",
    "updatedAt"
)
VALUES (
    'a3f8d7c2-91b4-4e65-8a20-6d9f2b1c5e70',
    'RENT',
    'Migrated from the previous expense category.',
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- 5. Connect existing expenses.
UPDATE "Expense"
SET "categoryId" = 'a3f8d7c2-91b4-4e65-8a20-6d9f2b1c5e70'
WHERE "category"::TEXT = 'RENT';

-- 6. Stop if any expense was not migrated.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "Expense"
        WHERE "categoryId" IS NULL
    ) THEN
        RAISE EXCEPTION
            'Some expenses have no matching migrated category.';
    END IF;
END $$;

-- 7. Remove old enum column and enum.
ALTER TABLE "Expense"
DROP COLUMN "category";

DROP TYPE "ExpenseCategory";

-- 8. Rename the new table to the Prisma model name.
ALTER TABLE "ExpenseCategory_new"
RENAME TO "ExpenseCategory";

ALTER TABLE "ExpenseCategory"
RENAME CONSTRAINT "ExpenseCategory_new_pkey"
TO "ExpenseCategory_pkey";

ALTER INDEX "ExpenseCategory_new_name_key"
RENAME TO "ExpenseCategory_name_key";

-- 9. Make categoryId required and add its index.
ALTER TABLE "Expense"
ALTER COLUMN "categoryId" SET NOT NULL;

CREATE INDEX "Expense_categoryId_expenseDate_idx"
ON "Expense"("categoryId", "expenseDate");

-- 10. Add the foreign key.
ALTER TABLE "Expense"
ADD CONSTRAINT "Expense_categoryId_fkey"
FOREIGN KEY ("categoryId")
REFERENCES "ExpenseCategory"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

COMMIT;
