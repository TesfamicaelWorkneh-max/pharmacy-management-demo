-- CreateEnum
CREATE TYPE "WebsiteAssetKey" AS ENUM ('LOGO', 'SIGN_IN_HERO');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "profileImageFileId" TEXT,
ADD COLUMN     "profileImageUrl" TEXT;

-- CreateTable
CREATE TABLE "WebsiteAsset" (
    "id" TEXT NOT NULL,
    "key" "WebsiteAssetKey" NOT NULL,
    "url" TEXT NOT NULL,
    "fileId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebsiteAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WebsiteAsset_key_key" ON "WebsiteAsset"("key");

-- CreateIndex
CREATE UNIQUE INDEX "WebsiteAsset_fileId_key" ON "WebsiteAsset"("fileId");
