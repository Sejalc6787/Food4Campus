-- StackFood-style admin operations foundation

ALTER TABLE "users"
    ADD COLUMN IF NOT EXISTS "isGoldMember" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS "goldMembershipSource" TEXT,
    ADD COLUMN IF NOT EXISTS "goldMembershipActivatedAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "goldMembershipExpiresAt" TIMESTAMP(3);

ALTER TABLE "menu_items"
    ADD COLUMN IF NOT EXISTS "preparedStock" INTEGER,
    ADD COLUMN IF NOT EXISTS "remainingStock" INTEGER;

CREATE TYPE "PartnerApplicationType" AS ENUM ('RESTAURANT', 'DELIVERYMAN');
CREATE TYPE "PartnerApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "KycStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');
CREATE TYPE "WalletOwnerType" AS ENUM ('ADMIN', 'RESTAURANT', 'DELIVERYMAN', 'CUSTOMER');
CREATE TYPE "WalletTransactionType" AS ENUM ('CREDIT', 'DEBIT', 'HOLD', 'RELEASE', 'ADJUSTMENT');
CREATE TYPE "WithdrawStatus" AS ENUM ('PENDING', 'APPROVED', 'PROCESSING', 'PAID', 'FAILED', 'REJECTED');
CREATE TYPE "CashCollectionStatus" AS ENUM ('PENDING', 'COLLECTED', 'ADJUSTED', 'CANCELLED');
CREATE TYPE "PayoutStatus" AS ENUM ('PENDING', 'CONTACT_CREATED', 'FUND_ACCOUNT_CREATED', 'PROCESSING', 'PAID', 'FAILED', 'CANCELLED');
CREATE TYPE "RefundStatus" AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'PROCESSING', 'REFUNDED', 'FAILED');
CREATE TYPE "CancellationRole" AS ENUM ('ADMIN', 'CUSTOMER', 'RESTAURANT', 'DELIVERYMAN');
CREATE TYPE "FundAccountType" AS ENUM ('BANK_ACCOUNT', 'UPI');

CREATE TABLE "partner_applications" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "type" "PartnerApplicationType" NOT NULL,
    "status" "PartnerApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "applicantName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "businessName" TEXT,
    "vehicleType" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "addressLine1" TEXT,
    "payload" JSONB,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdUserId" TEXT,
    "createdRestaurantId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "partner_applications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "kyc_documents" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "ownerType" "WalletOwnerType" NOT NULL,
    "ownerId" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "documentNumber" TEXT,
    "fileUrl" TEXT,
    "status" "KycStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "kyc_documents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "delivery_vehicles" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "deliverymanId" TEXT NOT NULL,
    "vehicleType" TEXT NOT NULL,
    "vehicleNumber" TEXT,
    "licenseNumber" TEXT,
    "insuranceNumber" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "delivery_vehicles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "delivery_shifts" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "deliverymanId" TEXT NOT NULL,
    "zoneId" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3),
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "lastLat" DOUBLE PRECISION,
    "lastLng" DOUBLE PRECISION,
    "lastSeenAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "delivery_shifts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "wallets" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "ownerType" "WalletOwnerType" NOT NULL,
    "ownerId" TEXT NOT NULL,
    "balance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "holdAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "wallet_transactions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "walletId" TEXT,
    "ownerType" "WalletOwnerType" NOT NULL,
    "ownerId" TEXT NOT NULL,
    "type" "WalletTransactionType" NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "openingBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "closingBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "note" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "wallet_transactions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "withdraw_requests" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "ownerType" "WalletOwnerType" NOT NULL,
    "ownerId" TEXT NOT NULL,
    "walletId" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "status" "WithdrawStatus" NOT NULL DEFAULT 'PENDING',
    "fundAccountType" "FundAccountType",
    "bankAccount" JSONB,
    "upi" TEXT,
    "razorpayContactId" TEXT,
    "razorpayFundAccountId" TEXT,
    "note" TEXT,
    "requestedBy" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "withdraw_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "cash_collections" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "collectorType" "WalletOwnerType" NOT NULL,
    "collectorId" TEXT NOT NULL,
    "orderId" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "status" "CashCollectionStatus" NOT NULL DEFAULT 'PENDING',
    "collectedBy" TEXT,
    "collectedAt" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "cash_collections_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payout_attempts" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "withdrawRequestId" TEXT,
    "ownerType" "WalletOwnerType" NOT NULL,
    "ownerId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT NOT NULL,
    "razorpayPayoutId" TEXT,
    "razorpayContactId" TEXT,
    "razorpayFundAccountId" TEXT,
    "utr" TEXT,
    "failureReason" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "requestPayload" JSONB,
    "responsePayload" JSONB,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "payout_attempts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "loyalty_point_transactions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "note" TEXT,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "loyalty_point_transactions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "referrals" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "referrerUserId" TEXT NOT NULL,
    "referredUserId" TEXT,
    "referralCode" TEXT NOT NULL,
    "rewardAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rewardPoints" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "referrals_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "cancellation_reasons" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "role" "CancellationRole" NOT NULL,
    "reason" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "cancellation_reasons_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "refund_requests" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "userId" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "reason" TEXT,
    "status" "RefundStatus" NOT NULL DEFAULT 'REQUESTED',
    "adminNote" TEXT,
    "processedBy" TEXT,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "refund_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notification_templates" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "variables" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "notification_templates_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "role_permissions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "permission" TEXT NOT NULL,
    "isAllowed" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "wallets_tenantId_ownerType_ownerId_key" ON "wallets"("tenantId", "ownerType", "ownerId");
CREATE UNIQUE INDEX "payout_attempts_idempotencyKey_key" ON "payout_attempts"("idempotencyKey");
CREATE UNIQUE INDEX "notification_templates_tenantId_channel_event_key" ON "notification_templates"("tenantId", "channel", "event");
CREATE UNIQUE INDEX "role_permissions_tenantId_role_permission_key" ON "role_permissions"("tenantId", "role", "permission");

CREATE INDEX "partner_applications_tenantId_idx" ON "partner_applications"("tenantId");
CREATE INDEX "partner_applications_type_idx" ON "partner_applications"("type");
CREATE INDEX "partner_applications_status_idx" ON "partner_applications"("status");
CREATE INDEX "partner_applications_phone_idx" ON "partner_applications"("phone");
CREATE INDEX "kyc_documents_tenantId_idx" ON "kyc_documents"("tenantId");
CREATE INDEX "kyc_documents_ownerType_ownerId_idx" ON "kyc_documents"("ownerType", "ownerId");
CREATE INDEX "kyc_documents_status_idx" ON "kyc_documents"("status");
CREATE INDEX "delivery_vehicles_tenantId_idx" ON "delivery_vehicles"("tenantId");
CREATE INDEX "delivery_vehicles_deliverymanId_idx" ON "delivery_vehicles"("deliverymanId");
CREATE INDEX "delivery_shifts_tenantId_idx" ON "delivery_shifts"("tenantId");
CREATE INDEX "delivery_shifts_deliverymanId_idx" ON "delivery_shifts"("deliverymanId");
CREATE INDEX "delivery_shifts_zoneId_idx" ON "delivery_shifts"("zoneId");
CREATE INDEX "delivery_shifts_isOnline_idx" ON "delivery_shifts"("isOnline");
CREATE INDEX "wallets_tenantId_idx" ON "wallets"("tenantId");
CREATE INDEX "wallets_ownerType_ownerId_idx" ON "wallets"("ownerType", "ownerId");
CREATE INDEX "wallet_transactions_tenantId_idx" ON "wallet_transactions"("tenantId");
CREATE INDEX "wallet_transactions_walletId_idx" ON "wallet_transactions"("walletId");
CREATE INDEX "wallet_transactions_ownerType_ownerId_idx" ON "wallet_transactions"("ownerType", "ownerId");
CREATE INDEX "wallet_transactions_referenceType_referenceId_idx" ON "wallet_transactions"("referenceType", "referenceId");
CREATE INDEX "withdraw_requests_tenantId_idx" ON "withdraw_requests"("tenantId");
CREATE INDEX "withdraw_requests_ownerType_ownerId_idx" ON "withdraw_requests"("ownerType", "ownerId");
CREATE INDEX "withdraw_requests_status_idx" ON "withdraw_requests"("status");
CREATE INDEX "cash_collections_tenantId_idx" ON "cash_collections"("tenantId");
CREATE INDEX "cash_collections_collectorType_collectorId_idx" ON "cash_collections"("collectorType", "collectorId");
CREATE INDEX "cash_collections_status_idx" ON "cash_collections"("status");
CREATE INDEX "cash_collections_orderId_idx" ON "cash_collections"("orderId");
CREATE INDEX "payout_attempts_tenantId_idx" ON "payout_attempts"("tenantId");
CREATE INDEX "payout_attempts_withdrawRequestId_idx" ON "payout_attempts"("withdrawRequestId");
CREATE INDEX "payout_attempts_ownerType_ownerId_idx" ON "payout_attempts"("ownerType", "ownerId");
CREATE INDEX "payout_attempts_status_idx" ON "payout_attempts"("status");
CREATE INDEX "loyalty_point_transactions_tenantId_idx" ON "loyalty_point_transactions"("tenantId");
CREATE INDEX "loyalty_point_transactions_userId_idx" ON "loyalty_point_transactions"("userId");
CREATE INDEX "referrals_tenantId_idx" ON "referrals"("tenantId");
CREATE INDEX "referrals_referrerUserId_idx" ON "referrals"("referrerUserId");
CREATE INDEX "referrals_referralCode_idx" ON "referrals"("referralCode");
CREATE INDEX "cancellation_reasons_tenantId_idx" ON "cancellation_reasons"("tenantId");
CREATE INDEX "cancellation_reasons_role_idx" ON "cancellation_reasons"("role");
CREATE INDEX "cancellation_reasons_isActive_idx" ON "cancellation_reasons"("isActive");
CREATE INDEX "refund_requests_tenantId_idx" ON "refund_requests"("tenantId");
CREATE INDEX "refund_requests_orderId_idx" ON "refund_requests"("orderId");
CREATE INDEX "refund_requests_status_idx" ON "refund_requests"("status");
CREATE INDEX "notification_templates_tenantId_idx" ON "notification_templates"("tenantId");
CREATE INDEX "notification_templates_isActive_idx" ON "notification_templates"("isActive");
CREATE INDEX "role_permissions_tenantId_idx" ON "role_permissions"("tenantId");
CREATE INDEX "role_permissions_role_idx" ON "role_permissions"("role");
