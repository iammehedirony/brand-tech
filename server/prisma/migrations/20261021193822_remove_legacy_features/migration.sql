-- AlterEnum
BEGIN;
CREATE TYPE "PaymentStatus_new" AS ENUM ('UNPAID', 'AWAITING_VERIFICATION', 'PAID');
ALTER TABLE "public"."Order" ALTER COLUMN "paymentStatus" DROP DEFAULT;
ALTER TABLE "Order" ALTER COLUMN "paymentStatus" TYPE "PaymentStatus_new" USING ("paymentStatus"::text::"PaymentStatus_new");
ALTER TYPE "PaymentStatus" RENAME TO "PaymentStatus_old";
ALTER TYPE "PaymentStatus_new" RENAME TO "PaymentStatus";
DROP TYPE "public"."PaymentStatus_old";
ALTER TABLE "Order" ALTER COLUMN "paymentStatus" SET DEFAULT 'UNPAID';
COMMIT;

-- DropForeignKey
ALTER TABLE "AuditLog" DROP CONSTRAINT "AuditLog_userId_fkey";

-- DropForeignKey
ALTER TABLE "Build" DROP CONSTRAINT "Build_userId_fkey";

-- DropForeignKey
ALTER TABLE "BuilderPart" DROP CONSTRAINT "BuilderPart_productId_fkey";

-- DropForeignKey
ALTER TABLE "CategoryOffer" DROP CONSTRAINT "CategoryOffer_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "CategoryOffer" DROP CONSTRAINT "CategoryOffer_offerId_fkey";

-- DropForeignKey
ALTER TABLE "CompareItem" DROP CONSTRAINT "CompareItem_productId_fkey";

-- DropForeignKey
ALTER TABLE "CompareItem" DROP CONSTRAINT "CompareItem_userId_fkey";

-- DropForeignKey
ALTER TABLE "NavigationItem" DROP CONSTRAINT "NavigationItem_parentId_fkey";

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_couponId_fkey";

-- DropForeignKey
ALTER TABLE "ProductOffer" DROP CONSTRAINT "ProductOffer_offerId_fkey";

-- DropForeignKey
ALTER TABLE "ProductOffer" DROP CONSTRAINT "ProductOffer_productId_fkey";

-- DropForeignKey
ALTER TABLE "Question" DROP CONSTRAINT "Question_productId_fkey";

-- DropForeignKey
ALTER TABLE "Question" DROP CONSTRAINT "Question_userId_fkey";

-- DropForeignKey
ALTER TABLE "Review" DROP CONSTRAINT "Review_productId_fkey";

-- DropForeignKey
ALTER TABLE "Review" DROP CONSTRAINT "Review_userId_fkey";

-- DropIndex
DROP INDEX "Product_part_idx";

-- AlterTable
ALTER TABLE "Order" DROP COLUMN "couponId",
DROP COLUMN "discount";

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "part",
DROP COLUMN "specifications";

-- DropTable
DROP TABLE "AuditLog";

-- DropTable
DROP TABLE "Build";

-- DropTable
DROP TABLE "BuilderPart";

-- DropTable
DROP TABLE "CategoryOffer";

-- DropTable
DROP TABLE "CompareItem";

-- DropTable
DROP TABLE "Coupon";

-- DropTable
DROP TABLE "FAQ";

-- DropTable
DROP TABLE "HomeSection";

-- DropTable
DROP TABLE "NavigationItem";

-- DropTable
DROP TABLE "Offer";

-- DropTable
DROP TABLE "ProductOffer";

-- DropTable
DROP TABLE "Question";

-- DropTable
DROP TABLE "Review";

-- DropTable
DROP TABLE "Showroom";

-- DropTable
DROP TABLE "StaticPage";

-- DropTable
DROP TABLE "StoreSetting";

-- DropTable
DROP TABLE "Testimonial";

-- DropEnum
DROP TYPE "ProductPart";
