-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'SALES_ORDER_SUBMITTED';
ALTER TYPE "NotificationType" ADD VALUE 'SALES_ORDER_CLAIMED';
ALTER TYPE "NotificationType" ADD VALUE 'SALES_ORDER_RETURNED';
ALTER TYPE "NotificationType" ADD VALUE 'SALES_ORDER_RESUBMITTED';
ALTER TYPE "NotificationType" ADD VALUE 'SALE_COMPLETED';
ALTER TYPE "NotificationType" ADD VALUE 'SALE_RETURN_REQUESTED';
ALTER TYPE "NotificationType" ADD VALUE 'SALE_RETURN_APPROVED';
ALTER TYPE "NotificationType" ADD VALUE 'SALE_RETURN_REJECTED';
