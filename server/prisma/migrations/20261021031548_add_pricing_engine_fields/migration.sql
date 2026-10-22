-- AlterTable
ALTER TABLE "Coupon" ADD COLUMN     "amountOff" DECIMAL(12,2),
ADD COLUMN     "maxUses" INTEGER,
ADD COLUMN     "minOrderValue" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "perUserLimit" INTEGER,
ADD COLUMN     "usageCount" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "percentOff" DROP NOT NULL;

-- CreateTable
CREATE TABLE "CategoryOffer" (
    "categoryId" INTEGER NOT NULL,
    "offerId" INTEGER NOT NULL,

    CONSTRAINT "CategoryOffer_pkey" PRIMARY KEY ("categoryId","offerId")
);

-- CreateIndex
CREATE INDEX "Coupon_active_startsAt_endsAt_idx" ON "Coupon"("active", "startsAt", "endsAt");

-- AddForeignKey
ALTER TABLE "CategoryOffer" ADD CONSTRAINT "CategoryOffer_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CategoryOffer" ADD CONSTRAINT "CategoryOffer_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
