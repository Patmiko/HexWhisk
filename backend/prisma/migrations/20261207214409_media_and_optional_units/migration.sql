/*
  Warnings:

  - You are about to drop the column `photoUrl` on the `Comment` table. All the data in the column will be lost.
  - You are about to drop the column `photoUrl` on the `Recipe` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "public"."MediaType" AS ENUM ('image', 'video');

-- AlterTable
ALTER TABLE "public"."Comment" DROP COLUMN "photoUrl";

-- AlterTable
ALTER TABLE "public"."Recipe" DROP COLUMN "photoUrl";

-- AlterTable
ALTER TABLE "public"."RecipeIngredient" ALTER COLUMN "unit" DROP NOT NULL,
ALTER COLUMN "unit" DROP DEFAULT;

-- CreateTable
CREATE TABLE "public"."RecipeMedia" (
    "id" TEXT NOT NULL,
    "recipeId" TEXT NOT NULL,
    "type" "public"."MediaType" NOT NULL,
    "url" TEXT NOT NULL,
    "thumbnailUrl" TEXT,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecipeMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."CommentImage" (
    "id" TEXT NOT NULL,
    "commentId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommentImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RecipeMedia_recipeId_position_idx" ON "public"."RecipeMedia"("recipeId", "position");

-- CreateIndex
CREATE INDEX "CommentImage_commentId_position_idx" ON "public"."CommentImage"("commentId", "position");

-- AddForeignKey
ALTER TABLE "public"."RecipeMedia" ADD CONSTRAINT "RecipeMedia_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "public"."Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."CommentImage" ADD CONSTRAINT "CommentImage_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "public"."Comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
