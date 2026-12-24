/*
  Warnings:

  - A unique constraint covering the columns `[shopSlug]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "BannerPosition" AS ENUM ('HERO', 'PROMO_BOTTOM');

-- DropIndex
DROP INDEX "Category_name_key";

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "sellerId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "shopBannerSubtitle" TEXT,
ADD COLUMN     "shopBannerTitle" TEXT,
ADD COLUMN     "shopBannerUrl" TEXT,
ADD COLUMN     "shopLogoUrl" TEXT,
ADD COLUMN     "shopSlug" TEXT;

-- CreateTable
CREATE TABLE "Banner" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "imageUrl" TEXT NOT NULL,
    "linkUrl" TEXT NOT NULL DEFAULT '/products',
    "ctaLabel" TEXT NOT NULL DEFAULT 'Shop Now',
    "position" "BannerPosition" NOT NULL DEFAULT 'HERO',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Banner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Banner_position_isActive_sortOrder_idx" ON "Banner"("position", "isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "Category_sellerId_idx" ON "Category"("sellerId");

-- CreateIndex
CREATE INDEX "Category_isActive_idx" ON "Category"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "User_shopSlug_key" ON "User"("shopSlug");

-- CreateIndex
CREATE INDEX "User_shopSlug_idx" ON "User"("shopSlug");

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
