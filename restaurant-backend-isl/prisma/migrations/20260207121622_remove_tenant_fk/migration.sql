-- DropForeignKey
ALTER TABLE "coupons" DROP CONSTRAINT "coupons_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "restaurants" DROP CONSTRAINT "restaurants_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "users" DROP CONSTRAINT "users_tenantId_fkey";
