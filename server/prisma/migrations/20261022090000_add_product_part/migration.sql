-- CreateEnum
CREATE TYPE "ProductPart" AS ENUM ('CPU', 'COOLER', 'MOTHERBOARD', 'MEMORY', 'STORAGE', 'GPU', 'PSU', 'CASE', 'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADSET', 'PERIPHERAL', 'OTHER');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN "part" "ProductPart" NOT NULL DEFAULT 'OTHER';

-- CreateIndex
CREATE INDEX "Product_part_idx" ON "Product"("part");
