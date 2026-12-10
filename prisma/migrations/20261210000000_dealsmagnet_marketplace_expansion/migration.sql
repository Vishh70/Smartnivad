-- Additive & Idempotent Migration: DealsMagnet-style marketplace expansion + baseline sync
-- Safe for existing production data: preserves all tables/columns/rows, adds missing tables, columns, indexes & guarded FKs.

-- CreateEnum (guarded)
DO $$ BEGIN
    CREATE TYPE "SocialPlatform" AS ENUM ('TELEGRAM', 'INSTAGRAM', 'FACEBOOK', 'TWITTER', 'LINKEDIN', 'WHATSAPP', 'DISCORD', 'PINTEREST');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE "PostStatus" AS ENUM ('PENDING', 'POSTING', 'SUCCESS', 'FAILED', 'FAILED_PERMANENT');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Ensure historical Auth / User / Social / Platform tables exist if prior DB skipped migration history
CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "password" TEXT,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,
    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Session" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS "WishlistFolder" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "slug" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WishlistFolder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "link" TEXT,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AutomationLog" (
    "id" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "store" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "oldPrice" DOUBLE PRECISION,
    "newPrice" DOUBLE PRECISION,
    "duration" DOUBLE PRECISION,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "errorMessage" TEXT,
    CONSTRAINT "AutomationLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ViewHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ViewHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ComparisonSEO" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "product1Id" TEXT NOT NULL,
    "product2Id" TEXT NOT NULL,
    "aiResult" JSONB NOT NULL,
    "winnerId" TEXT,
    "seoTitle" TEXT,
    "seoDesc" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ComparisonSEO_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PlatformSetting" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SocialPostQueue" (
    "id" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "platform" "SocialPlatform" NOT NULL,
    "status" "PostStatus" NOT NULL DEFAULT 'PENDING',
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "scheduledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "postedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SocialPostQueue_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SocialLog" (
    "id" TEXT NOT NULL,
    "platform" "SocialPlatform" NOT NULL,
    "dealId" TEXT NOT NULL,
    "status" "PostStatus" NOT NULL,
    "request" JSONB,
    "response" JSONB,
    "error" TEXT,
    "durationMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SocialLog_pkey" PRIMARY KEY ("id")
);

-- AlterTable: Admin
ALTER TABLE "Admin" ADD COLUMN IF NOT EXISTS "password" TEXT;

-- AlterTable: WishlistItem (additive + relax legacy sessionId NOT NULL if present)
ALTER TABLE "WishlistItem" ADD COLUMN IF NOT EXISTS "folderId" TEXT;
ALTER TABLE "WishlistItem" ADD COLUMN IF NOT EXISTS "userId" TEXT;
DO $$ BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'WishlistItem' AND column_name = 'sessionId'
    ) THEN
        ALTER TABLE "WishlistItem" ALTER COLUMN "sessionId" DROP NOT NULL;
    END IF;
END $$;

-- AlterTable: Deal
ALTER TABLE "Deal" ADD COLUMN IF NOT EXISTS "specifications" JSONB;
ALTER TABLE "Deal" ADD COLUMN IF NOT EXISTS "reviewCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Deal" ADD COLUMN IF NOT EXISTS "isPrime" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Deal" ADD COLUMN IF NOT EXISTS "saleEventId" TEXT;

-- AlterTable: Category
ALTER TABLE "Category" ADD COLUMN IF NOT EXISTS "parentId" TEXT;

-- AlterTable: Coupon
ALTER TABLE "Coupon" ADD COLUMN IF NOT EXISTS "instructions" TEXT;
ALTER TABLE "Coupon" ADD COLUMN IF NOT EXISTS "isVerified" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable: User
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "password" TEXT;

-- CreateTable: SaleEvent
CREATE TABLE IF NOT EXISTS "SaleEvent" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "bannerUrl" TEXT,
    "storeId" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "status" "PublishStatus" NOT NULL DEFAULT 'PUBLISHED',
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "seoTitle" TEXT,
    "seoDesc" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SaleEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable: PriceAlert
CREATE TABLE IF NOT EXISTS "PriceAlert" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "targetPrice" DOUBLE PRECISION NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "triggeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PriceAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable: AffiliateLink
CREATE TABLE IF NOT EXISTS "AffiliateLink" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "baseUrl" TEXT NOT NULL,
    "trackingParam" TEXT NOT NULL,
    "trackingId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AffiliateLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable: ContactMessage
CREATE TABLE IF NOT EXISTS "ContactMessage" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable: AdminAuditLog
CREATE TABLE IF NOT EXISTS "AdminAuditLog" (
    "id" TEXT NOT NULL,
    "adminEmail" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable: NotificationPreference
CREATE TABLE IF NOT EXISTS "NotificationPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "emailEnabled" BOOLEAN NOT NULL DEFAULT true,
    "webPushEnabled" BOOLEAN NOT NULL DEFAULT false,
    "whatsappPhone" TEXT,
    "whatsappOptIn" BOOLEAN NOT NULL DEFAULT false,
    "telegramOptIn" BOOLEAN NOT NULL DEFAULT false,
    "minDiscount" INTEGER NOT NULL DEFAULT 30,
    "pushSubscription" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");
CREATE UNIQUE INDEX IF NOT EXISTS "Session_sessionToken_key" ON "Session"("sessionToken");
CREATE UNIQUE INDEX IF NOT EXISTS "VerificationToken_token_key" ON "VerificationToken"("token");
CREATE UNIQUE INDEX IF NOT EXISTS "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");
CREATE UNIQUE INDEX IF NOT EXISTS "WishlistFolder_slug_key" ON "WishlistFolder"("slug");
CREATE INDEX IF NOT EXISTS "WishlistFolder_userId_idx" ON "WishlistFolder"("userId");
CREATE INDEX IF NOT EXISTS "WishlistItem_userId_idx" ON "WishlistItem"("userId");
CREATE INDEX IF NOT EXISTS "WishlistItem_folderId_idx" ON "WishlistItem"("folderId");
CREATE UNIQUE INDEX IF NOT EXISTS "WishlistItem_userId_dealId_key" ON "WishlistItem"("userId", "dealId");
CREATE INDEX IF NOT EXISTS "Notification_userId_idx" ON "Notification"("userId");
CREATE INDEX IF NOT EXISTS "Notification_createdAt_idx" ON "Notification"("createdAt");
CREATE INDEX IF NOT EXISTS "AutomationLog_dealId_idx" ON "AutomationLog"("dealId");
CREATE INDEX IF NOT EXISTS "AutomationLog_status_idx" ON "AutomationLog"("status");
CREATE INDEX IF NOT EXISTS "AutomationLog_checkedAt_idx" ON "AutomationLog"("checkedAt");
CREATE INDEX IF NOT EXISTS "ViewHistory_userId_idx" ON "ViewHistory"("userId");
CREATE INDEX IF NOT EXISTS "ViewHistory_dealId_idx" ON "ViewHistory"("dealId");
CREATE INDEX IF NOT EXISTS "ViewHistory_viewedAt_idx" ON "ViewHistory"("viewedAt");
CREATE UNIQUE INDEX IF NOT EXISTS "ComparisonSEO_slug_key" ON "ComparisonSEO"("slug");
CREATE INDEX IF NOT EXISTS "ComparisonSEO_slug_idx" ON "ComparisonSEO"("slug");
CREATE INDEX IF NOT EXISTS "ComparisonSEO_product1Id_idx" ON "ComparisonSEO"("product1Id");
CREATE INDEX IF NOT EXISTS "ComparisonSEO_product2Id_idx" ON "ComparisonSEO"("product2Id");
CREATE UNIQUE INDEX IF NOT EXISTS "PlatformSetting_key_key" ON "PlatformSetting"("key");
CREATE INDEX IF NOT EXISTS "SocialPostQueue_status_scheduledAt_idx" ON "SocialPostQueue"("status", "scheduledAt");
CREATE INDEX IF NOT EXISTS "SocialPostQueue_dealId_idx" ON "SocialPostQueue"("dealId");
CREATE INDEX IF NOT EXISTS "SocialPostQueue_platform_idx" ON "SocialPostQueue"("platform");
CREATE INDEX IF NOT EXISTS "SocialLog_dealId_idx" ON "SocialLog"("dealId");
CREATE INDEX IF NOT EXISTS "SocialLog_createdAt_idx" ON "SocialLog"("createdAt");
CREATE INDEX IF NOT EXISTS "Deal_saleEventId_idx" ON "Deal"("saleEventId");
CREATE INDEX IF NOT EXISTS "Deal_status_inStock_createdAt_idx" ON "Deal"("status", "inStock", "createdAt");
CREATE INDEX IF NOT EXISTS "Deal_currentPrice_idx" ON "Deal"("currentPrice");
CREATE INDEX IF NOT EXISTS "Deal_rating_idx" ON "Deal"("rating");
CREATE INDEX IF NOT EXISTS "Category_parentId_idx" ON "Category"("parentId");
CREATE INDEX IF NOT EXISTS "Coupon_status_expiresAt_idx" ON "Coupon"("status", "expiresAt");
CREATE UNIQUE INDEX IF NOT EXISTS "SaleEvent_slug_key" ON "SaleEvent"("slug");
CREATE INDEX IF NOT EXISTS "SaleEvent_slug_idx" ON "SaleEvent"("slug");
CREATE INDEX IF NOT EXISTS "SaleEvent_storeId_idx" ON "SaleEvent"("storeId");
CREATE INDEX IF NOT EXISTS "SaleEvent_status_startDate_endDate_idx" ON "SaleEvent"("status", "startDate", "endDate");
CREATE UNIQUE INDEX IF NOT EXISTS "PriceAlert_userId_dealId_key" ON "PriceAlert"("userId", "dealId");
CREATE INDEX IF NOT EXISTS "PriceAlert_dealId_isActive_idx" ON "PriceAlert"("dealId", "isActive");
CREATE INDEX IF NOT EXISTS "PriceAlert_userId_idx" ON "PriceAlert"("userId");
CREATE INDEX IF NOT EXISTS "AffiliateLink_storeId_idx" ON "AffiliateLink"("storeId");
CREATE INDEX IF NOT EXISTS "AffiliateLink_isActive_idx" ON "AffiliateLink"("isActive");
CREATE INDEX IF NOT EXISTS "ContactMessage_status_idx" ON "ContactMessage"("status");
CREATE INDEX IF NOT EXISTS "ContactMessage_createdAt_idx" ON "ContactMessage"("createdAt");
CREATE INDEX IF NOT EXISTS "AdminAuditLog_adminEmail_idx" ON "AdminAuditLog"("adminEmail");
CREATE INDEX IF NOT EXISTS "AdminAuditLog_entityType_idx" ON "AdminAuditLog"("entityType");
CREATE INDEX IF NOT EXISTS "AdminAuditLog_createdAt_idx" ON "AdminAuditLog"("createdAt");
CREATE UNIQUE INDEX IF NOT EXISTS "NotificationPreference_userId_key" ON "NotificationPreference"("userId");

-- Guarded ForeignKeys
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Account_userId_fkey') THEN
        ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Session_userId_fkey') THEN
        ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WishlistFolder_userId_fkey') THEN
        ALTER TABLE "WishlistFolder" ADD CONSTRAINT "WishlistFolder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WishlistItem_userId_fkey') THEN
        ALTER TABLE "WishlistItem" ADD CONSTRAINT "WishlistItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WishlistItem_folderId_fkey') THEN
        ALTER TABLE "WishlistItem" ADD CONSTRAINT "WishlistItem_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "WishlistFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Notification_userId_fkey') THEN
        ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AutomationLog_dealId_fkey') THEN
        ALTER TABLE "AutomationLog" ADD CONSTRAINT "AutomationLog_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ViewHistory_dealId_fkey') THEN
        ALTER TABLE "ViewHistory" ADD CONSTRAINT "ViewHistory_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ViewHistory_userId_fkey') THEN
        ALTER TABLE "ViewHistory" ADD CONSTRAINT "ViewHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SocialPostQueue_dealId_fkey') THEN
        ALTER TABLE "SocialPostQueue" ADD CONSTRAINT "SocialPostQueue_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Category_parentId_fkey') THEN
        ALTER TABLE "Category" ADD CONSTRAINT "Category_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Deal_saleEventId_fkey') THEN
        ALTER TABLE "Deal" ADD CONSTRAINT "Deal_saleEventId_fkey" FOREIGN KEY ("saleEventId") REFERENCES "SaleEvent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SaleEvent_storeId_fkey') THEN
        ALTER TABLE "SaleEvent" ADD CONSTRAINT "SaleEvent_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PriceAlert_userId_fkey') THEN
        ALTER TABLE "PriceAlert" ADD CONSTRAINT "PriceAlert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PriceAlert_dealId_fkey') THEN
        ALTER TABLE "PriceAlert" ADD CONSTRAINT "PriceAlert_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AffiliateLink_storeId_fkey') THEN
        ALTER TABLE "AffiliateLink" ADD CONSTRAINT "AffiliateLink_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'NotificationPreference_userId_fkey') THEN
        ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
