-- AlterTable
ALTER TABLE "public"."DealRegistrationReport" ADD COLUMN     "newAccountFlag" TEXT;

-- CreateTable
CREATE TABLE "public"."OpportunityInsight" (
    "id" TEXT NOT NULL,
    "partnerAccountId" TEXT,
    "sheetName" TEXT NOT NULL,
    "quarter" TEXT,
    "partnerNumber" TEXT,
    "fullName" TEXT,
    "companyName" TEXT,
    "email" TEXT,
    "distributor" TEXT,
    "country" TEXT,
    "category" TEXT,
    "region" TEXT,
    "opportunityInfo" TEXT,
    "giftAmount" DECIMAL(18,2),
    "attachOk" TEXT,
    "hitachiOk" TEXT,
    "status" TEXT,
    "attachComments" TEXT,
    "hitachiComments" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OpportunityInsight_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "public"."OpportunityInsight" ADD CONSTRAINT "OpportunityInsight_partnerAccountId_fkey" FOREIGN KEY ("partnerAccountId") REFERENCES "public"."PartnerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
