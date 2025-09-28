-- CreateEnum
CREATE TYPE "public"."UserRole" AS ENUM ('ADMIN', 'USER');

-- CreateTable
CREATE TABLE "public"."User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "role" "public"."UserRole" NOT NULL DEFAULT 'USER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(18,2) NOT NULL,
    "sku" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "ownerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PartnerAccount" (
    "id" TEXT NOT NULL,
    "createdDate" TIMESTAMP(3),
    "geo" TEXT,
    "city" TEXT,
    "stateProvince" TEXT,
    "region" TEXT,
    "district" TEXT,
    "country" TEXT,
    "accountName" TEXT NOT NULL,
    "primaryDistributor" TEXT,
    "partnerNumber" TEXT,
    "accountType" TEXT,
    "programLevel" TEXT,
    "secondaryPartnerType" TEXT,
    "partnerManager" TEXT,
    "accountId" TEXT,
    "accountOwner" TEXT,
    "businessModel" TEXT,
    "website" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartnerAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."RegisteredSeller" (
    "id" TEXT NOT NULL,
    "partnerAccountId" TEXT,
    "partnerNumber" TEXT,
    "fullName" TEXT NOT NULL,
    "companyName" TEXT,
    "email" TEXT NOT NULL,
    "distributor" TEXT,
    "country" TEXT,
    "region" TEXT,
    "registrationDate" TIMESTAMP(3),
    "emailSent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RegisteredSeller_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PartnerData" (
    "id" TEXT NOT NULL,
    "partnerAccountId" TEXT,
    "createdDate" TIMESTAMP(3),
    "geo" TEXT,
    "city" TEXT,
    "stateProvince" TEXT,
    "region" TEXT,
    "district" TEXT,
    "country" TEXT,
    "accountName" TEXT NOT NULL,
    "primaryDistributor" TEXT,
    "partnerNumber" TEXT,
    "accountType" TEXT,
    "programLevel" TEXT,
    "secondaryPartnerType" TEXT,
    "partnerManager" TEXT,
    "accountId" TEXT,
    "accountOwner" TEXT,
    "businessModel" TEXT,
    "website" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartnerData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DealRegistrationReport" (
    "id" TEXT NOT NULL,
    "partnerAccountId" TEXT,
    "reportName" TEXT,
    "newPartnerFlag" TEXT,
    "accountName" TEXT,
    "billToName" TEXT,
    "resellerName" TEXT,
    "opportunityName" TEXT,
    "forecastCategory" TEXT,
    "netDiCurrency" DECIMAL(18,2),
    "grossDiCurrency" DECIMAL(18,2),
    "netDiTransaction" DECIMAL(18,2),
    "grossDiTransaction" DECIMAL(18,2),
    "currency" TEXT,
    "partnerSourcedType" TEXT,
    "dealRegistrationNumber" TEXT,
    "dealRegistrationStatus" TEXT,
    "opportunityOwner" TEXT,
    "createdBy" TEXT,
    "createdByName" TEXT,
    "createdByRoleType" TEXT,
    "createdDate" TIMESTAMP(3),
    "opportunityType" TEXT,
    "opportunityId" TEXT,
    "quoted" BOOLEAN,
    "primaryQuote" TEXT,
    "quoteStatus" TEXT,
    "revenueRecognitionTrigger" TEXT,
    "fiscalPeriod" TEXT,
    "fiscalYear" TEXT,
    "billDate" TIMESTAMP(3),
    "bookDate" TIMESTAMP(3),
    "partnerManagerComments" TEXT,
    "comments" TEXT,
    "nextStep" TEXT,
    "geo" TEXT,
    "region" TEXT,
    "district" TEXT,
    "subDistrict" TEXT,
    "country" TEXT,
    "accountSegment" TEXT,
    "accountRecordType" TEXT,
    "accountServiceType" TEXT,
    "billToPartnerNumber" TEXT,
    "billToPartnerType" TEXT,
    "billToSecondaryType" TEXT,
    "billToServiceType" TEXT,
    "resellerPartnerNumber" TEXT,
    "resellerPrimaryType" TEXT,
    "resellerSecondaryType" TEXT,
    "resellerServiceType" TEXT,
    "externalOpportunityId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DealRegistrationReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DropdownEntry" (
    "id" TEXT NOT NULL,
    "region" TEXT,
    "category" TEXT,
    "appointmentStatus" TEXT,
    "incentiveAmount" DECIMAL(18,2),
    "partnerNotified" TEXT,
    "incentivePaid" TEXT,
    "required1099" TEXT,
    "sent1099" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DropdownEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."DiscoverExclusion" (
    "id" TEXT NOT NULL,
    "createdDate" TIMESTAMP(3),
    "geo" TEXT,
    "city" TEXT,
    "stateProvince" TEXT,
    "region" TEXT,
    "district" TEXT,
    "country" TEXT,
    "accountName" TEXT NOT NULL,
    "primaryDistributor" TEXT,
    "partnerNumber" TEXT,
    "accountType" TEXT,
    "programLevel" TEXT,
    "secondaryPartnerType" TEXT,
    "partnerManager" TEXT,
    "accountId" TEXT,
    "accountOwner" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscoverExclusion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Certification" (
    "id" TEXT NOT NULL,
    "partnerAccountId" TEXT,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "companyEmail" TEXT NOT NULL,
    "affiliationGroup" TEXT,
    "affiliation" TEXT,
    "affiliationCode" TEXT,
    "alternateEmail" TEXT,
    "companyName" TEXT,
    "addressState" TEXT,
    "addressCountry" TEXT,
    "addressRegion" TEXT,
    "examCode" TEXT,
    "certificationName" TEXT,
    "certificationActiveDate" TIMESTAMP(3),
    "certificationExpirationDate" TIMESTAMP(3),
    "status" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Certification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."IncentiveSubmission" (
    "id" TEXT NOT NULL,
    "partnerAccountId" TEXT,
    "quarter" TEXT,
    "claimDate" TIMESTAMP(3),
    "partnerNumber" TEXT,
    "partnerSellerFullName" TEXT,
    "partnerCompanyName" TEXT,
    "email" TEXT,
    "distributor" TEXT,
    "country" TEXT,
    "region" TEXT,
    "category" TEXT,
    "categoryStatus" TEXT,
    "statusDate" TIMESTAMP(3),
    "endUserAccountName" TEXT,
    "attachOk" TEXT,
    "hitachiOk" TEXT,
    "attachComments" TEXT,
    "hitachiComments" TEXT,
    "incentiveAmount" DECIMAL(18,2),
    "partnerNotified" TEXT,
    "incentivePaid" TEXT,
    "required1099" TEXT,
    "sent1099" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IncentiveSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "public"."User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Product_sku_key" ON "public"."Product"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "PartnerAccount_partnerNumber_key" ON "public"."PartnerAccount"("partnerNumber");

-- CreateIndex
CREATE UNIQUE INDEX "PartnerAccount_accountId_key" ON "public"."PartnerAccount"("accountId");

-- AddForeignKey
ALTER TABLE "public"."Product" ADD CONSTRAINT "Product_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."RegisteredSeller" ADD CONSTRAINT "RegisteredSeller_partnerAccountId_fkey" FOREIGN KEY ("partnerAccountId") REFERENCES "public"."PartnerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PartnerData" ADD CONSTRAINT "PartnerData_partnerAccountId_fkey" FOREIGN KEY ("partnerAccountId") REFERENCES "public"."PartnerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DealRegistrationReport" ADD CONSTRAINT "DealRegistrationReport_partnerAccountId_fkey" FOREIGN KEY ("partnerAccountId") REFERENCES "public"."PartnerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Certification" ADD CONSTRAINT "Certification_partnerAccountId_fkey" FOREIGN KEY ("partnerAccountId") REFERENCES "public"."PartnerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."IncentiveSubmission" ADD CONSTRAINT "IncentiveSubmission_partnerAccountId_fkey" FOREIGN KEY ("partnerAccountId") REFERENCES "public"."PartnerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
