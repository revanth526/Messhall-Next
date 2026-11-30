-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('STUDENT', 'STAFF', 'ADMIN');

-- CreateEnum
CREATE TYPE "MealType" AS ENUM ('BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER');

-- CreateEnum
CREATE TYPE "DietaryPref" AS ENUM ('VEG', 'NON_VEG', 'JAIN');

-- CreateEnum
CREATE TYPE "ParticipationStatus" AS ENUM ('OPTED_IN', 'SKIPPED', 'SERVED');

-- CreateEnum
CREATE TYPE "LedgerType" AS ENUM ('MONTHLY_FEE', 'REBATE_CREDIT', 'EXTRA_ITEM', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "WastageLevel" AS ENUM ('LOW', 'MODERATE', 'HIGH');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'STUDENT',
    "rollNumber" TEXT,
    "hostelBlock" TEXT,
    "roomNumber" TEXT,
    "dietaryPref" "DietaryPref" NOT NULL DEFAULT 'VEG',
    "monthlyBaseFee" INTEGER NOT NULL DEFAULT 3600,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MenuSlot" (
    "id" TEXT NOT NULL,
    "serviceDate" TEXT NOT NULL,
    "mealType" "MealType" NOT NULL,
    "title" TEXT NOT NULL,
    "items" TEXT[],
    "servingWindow" TEXT NOT NULL,
    "rebateValue" INTEGER NOT NULL DEFAULT 45,
    "calories" INTEGER NOT NULL DEFAULT 650,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MenuSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MealParticipation" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "menuSlotId" TEXT NOT NULL,
    "status" "ParticipationStatus" NOT NULL DEFAULT 'OPTED_IN',
    "passCode" TEXT NOT NULL,
    "optedOutAt" TIMESTAMP(3),
    "servedAt" TIMESTAMP(3),
    "verifiedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MealParticipation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerEntry" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "type" "LedgerType" NOT NULL,
    "description" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeedbackEntry" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "menuSlotId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "wastageLevel" "WastageLevel" NOT NULL DEFAULT 'LOW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeedbackEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KitchenPrepLog" (
    "id" TEXT NOT NULL,
    "menuSlotId" TEXT NOT NULL,
    "prepared" INTEGER NOT NULL,
    "wastageKg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "notes" TEXT,
    "loggedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitchenPrepLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_rollNumber_key" ON "User"("rollNumber");

-- CreateIndex
CREATE INDEX "MenuSlot_serviceDate_idx" ON "MenuSlot"("serviceDate");

-- CreateIndex
CREATE UNIQUE INDEX "MenuSlot_serviceDate_mealType_key" ON "MenuSlot"("serviceDate", "mealType");

-- CreateIndex
CREATE UNIQUE INDEX "MealParticipation_passCode_key" ON "MealParticipation"("passCode");

-- CreateIndex
CREATE INDEX "MealParticipation_menuSlotId_status_idx" ON "MealParticipation"("menuSlotId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "MealParticipation_studentId_menuSlotId_key" ON "MealParticipation"("studentId", "menuSlotId");

-- CreateIndex
CREATE INDEX "LedgerEntry_studentId_month_idx" ON "LedgerEntry"("studentId", "month");

-- CreateIndex
CREATE UNIQUE INDEX "FeedbackEntry_studentId_menuSlotId_key" ON "FeedbackEntry"("studentId", "menuSlotId");

-- CreateIndex
CREATE UNIQUE INDEX "KitchenPrepLog_menuSlotId_key" ON "KitchenPrepLog"("menuSlotId");

-- AddForeignKey
ALTER TABLE "MealParticipation" ADD CONSTRAINT "MealParticipation_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealParticipation" ADD CONSTRAINT "MealParticipation_menuSlotId_fkey" FOREIGN KEY ("menuSlotId") REFERENCES "MenuSlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealParticipation" ADD CONSTRAINT "MealParticipation_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedbackEntry" ADD CONSTRAINT "FeedbackEntry_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedbackEntry" ADD CONSTRAINT "FeedbackEntry_menuSlotId_fkey" FOREIGN KEY ("menuSlotId") REFERENCES "MenuSlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitchenPrepLog" ADD CONSTRAINT "KitchenPrepLog_menuSlotId_fkey" FOREIGN KEY ("menuSlotId") REFERENCES "MenuSlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KitchenPrepLog" ADD CONSTRAINT "KitchenPrepLog_loggedById_fkey" FOREIGN KEY ("loggedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

