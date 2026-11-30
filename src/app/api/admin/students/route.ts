import { NextResponse } from "next/server";
import { z } from "zod";
import { DietaryPref, Role } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { safeReadRequestJson } from "@/lib/http";

const approveSchema = z.object({
  rollNumber: z.string().trim().min(4, "Enter a valid roll number").max(32),
  email: z.string().trim().email("Enter a valid college email"),
  fullName: z.string().trim().max(120).optional(),
  hostelBlock: z.string().trim().max(80).optional(),
  roomNumber: z.string().trim().max(24).optional(),
  dietaryPref: z.nativeEnum(DietaryPref).optional(),
});

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const [approved, registeredUsers] = await Promise.all([
      prisma.approvedStudent.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.findMany({
        where: { role: Role.STUDENT },
        select: {
          id: true,
          rollNumber: true,
          email: true,
          name: true,
          hostelBlock: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const registeredRolls = new Set(
      registeredUsers
        .map((u) => u.rollNumber?.toUpperCase())
        .filter((v): v is string => Boolean(v))
    );
    const registeredEmails = new Set(
      registeredUsers.map((u) => u.email.toLowerCase())
    );

    return NextResponse.json({
      approvedStudents: approved.map((a) => ({
        ...a,
        registered:
          registeredRolls.has(a.rollNumber.toUpperCase()) ||
          registeredEmails.has(a.email.toLowerCase()),
      })),
      registeredStudents: registeredUsers,
    });
  } catch (error) {
    console.error("Admin students GET error:", error);
    return NextResponse.json(
      { error: "Unable to load student eligibility records" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const bodyResult = await safeReadRequestJson(request);
    if (!bodyResult.ok) {
      return NextResponse.json({ error: bodyResult.error }, { status: 400 });
    }

    const parsed = approveSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid student details" },
        { status: 400 }
      );
    }

    const rollNumber = parsed.data.rollNumber.trim().toUpperCase();
    const email = parsed.data.email.trim().toLowerCase();

    const existing = await prisma.approvedStudent.findFirst({
      where: {
        OR: [
          { rollNumber: { equals: rollNumber, mode: "insensitive" } },
          { email },
        ],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Roll number or email is already on the approved list" },
        { status: 409 }
      );
    }

    const created = await prisma.approvedStudent.create({
      data: {
        rollNumber,
        email,
        fullName: parsed.data.fullName || null,
        hostelBlock: parsed.data.hostelBlock || null,
        roomNumber: parsed.data.roomNumber || null,
        dietaryPref: parsed.data.dietaryPref ?? DietaryPref.VEG,
        addedById: user.id,
      },
    });

    return NextResponse.json({ approvedStudent: created }, { status: 201 });
  } catch (error) {
    console.error("Admin students POST error:", error);
    return NextResponse.json(
      { error: "Unable to add approved student" },
      { status: 500 }
    );
  }
}
