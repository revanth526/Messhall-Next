import { NextResponse } from "next/server";
import { z } from "zod";
import { WastageLevel } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { safeReadRequestJson } from "@/lib/http";

const feedbackSchema = z.object({
  menuSlotId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "Notes must be at least 3 characters").max(400),
  wastageLevel: z.nativeEnum(WastageLevel),
});

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bodyResult = await safeReadRequestJson(request);
    if (!bodyResult.ok) {
      return NextResponse.json({ error: bodyResult.error }, { status: 400 });
    }

    const parsed = feedbackSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide a rating (1-5) and a note of at least 3 characters" },
        { status: 400 }
      );
    }

    const { menuSlotId, rating, comment, wastageLevel } = parsed.data;

    const slotExists = await prisma.menuSlot.findUnique({
      where: { id: menuSlotId },
      select: { id: true },
    });

    if (!slotExists) {
      return NextResponse.json(
        { error: "Selected meal slot was not found" },
        { status: 404 }
      );
    }

    const feedback = await prisma.feedbackEntry.upsert({
      where: {
        studentId_menuSlotId: {
          studentId: user.id,
          menuSlotId,
        },
      },
      update: {
        rating,
        comment,
        wastageLevel,
      },
      create: {
        studentId: user.id,
        menuSlotId,
        rating,
        comment,
        wastageLevel,
      },
    });

    return NextResponse.json({ feedback }, { status: 200 });
  } catch (error) {
    console.error("Student feedback error:", error);
    return NextResponse.json(
      { error: "Unable to save meal feedback right now" },
      { status: 500 }
    );
  }
}
