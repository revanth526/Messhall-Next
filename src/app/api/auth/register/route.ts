import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { LedgerType, ParticipationStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { safeReadRequestJson } from "@/lib/http";
import { toDateKey, toMonthKey } from "@/lib/dates";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name").max(120),
    email: z.string().trim().email("Enter a valid college email address"),
    rollNumber: z
      .string()
      .trim()
      .min(4, "Enter a valid college roll number")
      .max(32),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export async function POST(request: Request) {
  try {
    const bodyResult = await safeReadRequestJson(request);
    if (!bodyResult.ok) {
      return NextResponse.json({ error: bodyResult.error }, { status: 400 });
    }

    const parsed = registerSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message;
      return NextResponse.json(
        { error: firstIssue || "Check your registration details" },
        { status: 400 }
      );
    }

    const fullName = parsed.data.fullName.trim();
    const email = parsed.data.email.trim().toLowerCase();
    const rollNumber = parsed.data.rollNumber.trim().toUpperCase();

    // 1. Check duplicate user accounts first (clear feedback for already-registered students)
    const existingByEmail = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existingByEmail) {
      return NextResponse.json(
        { error: "An account with this college email already exists" },
        { status: 409 }
      );
    }

    const existingByRoll = await prisma.user.findFirst({
      where: { rollNumber: { equals: rollNumber, mode: "insensitive" } },
      select: { id: true },
    });
    if (existingByRoll) {
      return NextResponse.json(
        { error: "An account with this roll number already exists" },
        { status: 409 }
      );
    }

    // 2. Verify admin-approved student eligibility (rollNumber + email must match)
    const approved = await prisma.approvedStudent.findFirst({
      where: { rollNumber: { equals: rollNumber, mode: "insensitive" } },
    });

    if (!approved || approved.email.toLowerCase() !== email) {
      return NextResponse.json(
        {
          error:
            "This roll number and college email are not on the admin-approved student list. Contact the dining office.",
        },
        { status: 403 }
      );
    }

    // 3. Hash password and create STUDENT account atomically
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const today = toDateKey();
    const currentMonth = toMonthKey();

    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          name: fullName,
          role: Role.STUDENT,
          rollNumber,
          hostelBlock: approved.hostelBlock ?? "Main Hostel",
          roomNumber: approved.roomNumber ?? null,
          dietaryPref: approved.dietaryPref,
          monthlyBaseFee: 3600,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          rollNumber: true,
          hostelBlock: true,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          studentId: user.id,
          month: currentMonth,
          type: LedgerType.MONTHLY_FEE,
          description: `Monthly Mess Subscription (${currentMonth})`,
          amount: 3600,
        },
      });

      const upcomingSlots = await tx.menuSlot.findMany({
        where: { serviceDate: { gte: today } },
        select: { id: true, serviceDate: true, mealType: true },
      });

      const suffix = rollNumber.slice(-3);
      for (const slot of upcomingSlots) {
        const dateCompact = slot.serviceDate.replace(/-/g, "").slice(4);
        const mealCode = slot.mealType.slice(0, 1);
        const passCode = `MH-${dateCompact}-${mealCode}-${suffix}`;

        await tx.mealParticipation.create({
          data: {
            studentId: user.id,
            menuSlotId: slot.id,
            status: ParticipationStatus.OPTED_IN,
            passCode,
          },
        });
      }

      return user;
    });

    return NextResponse.json({ user: createdUser }, { status: 201 });
  } catch (error) {
    console.error("Student registration error:", error);
    return NextResponse.json(
      { error: "Unable to complete registration right now" },
      { status: 500 }
    );
  }
}
