import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { safeReadRequestJson } from "@/lib/http";

const loginSchema = z
  .object({
    identifier: z.string().trim().min(1).optional(),
    email: z.string().trim().min(1).optional(),
    password: z.string().min(1),
  })
  .refine((data) => Boolean(data.identifier || data.email), {
    message: "Enter your roll number or email address",
  });

export async function POST(request: Request) {
  try {
    const bodyResult = await safeReadRequestJson(request);
    if (!bodyResult.ok) {
      return NextResponse.json({ error: bodyResult.error }, { status: 400 });
    }

    const parsed = loginSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter your roll number or email and password" },
        { status: 400 }
      );
    }

    const rawIdentifier = (
      parsed.data.identifier ||
      parsed.data.email ||
      ""
    ).trim();
    const isEmailLogin = rawIdentifier.includes("@");

    const user = isEmailLogin
      ? await prisma.user.findUnique({
          where: { email: rawIdentifier.toLowerCase() },
        })
      : await prisma.user.findFirst({
          where: {
            rollNumber: { equals: rawIdentifier, mode: "insensitive" },
          },
        });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Enforce role-appropriate identifier:
    // Students log in with college roll number; Admin & Staff log in with email.
    if (isEmailLogin && user.role === Role.STUDENT) {
      return NextResponse.json(
        { error: "Students must sign in using their college roll number" },
        { status: 401 }
      );
    }

    if (!isEmailLogin && user.role !== Role.STUDENT) {
      return NextResponse.json(
        { error: "Staff and administrators must sign in using their email address" },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    await setSessionCookie({
      userId: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        rollNumber: user.rollNumber,
        hostelBlock: user.hostelBlock,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now" },
      { status: 500 }
    );
  }
}
