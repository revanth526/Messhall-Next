-- CreateTable
CREATE TABLE "ApprovedStudent" (
    "id" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "fullName" TEXT,
    "hostelBlock" TEXT,
    "roomNumber" TEXT,
    "dietaryPref" "DietaryPref" NOT NULL DEFAULT 'VEG',
    "addedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApprovedStudent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ApprovedStudent_rollNumber_key" ON "ApprovedStudent"("rollNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ApprovedStudent_email_key" ON "ApprovedStudent"("email");

-- AddForeignKey
ALTER TABLE "ApprovedStudent" ADD CONSTRAINT "ApprovedStudent_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
