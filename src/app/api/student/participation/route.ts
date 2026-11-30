import { NextResponse } from "next/server";
import { z } from "zod";
import { LedgerType, ParticipationStatus } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toDateKey } from "@/lib/dates";

import { safeReadRequestJson } from "@/lib/http";

const toggleSchema = z.object({
  menuSlotId: z.string().min(1),
  action: z.enum(["OPT_IN", "SKIP"]),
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
    const parsed = toggleSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { menuSlotId, action } = parsed.data;

  const slot = await prisma.menuSlot.findUnique({
    where: { id: menuSlotId },
  });
  if (!slot) {
    return NextResponse.json({ error: "Menu slot not found" }, { status: 404 });
  }

  const today = toDateKey();
  if (slot.serviceDate < today) {
    return NextResponse.json(
      { error: "Past meal slots cannot be modified" },
      { status: 400 }
    );
  }

  const existing = await prisma.mealParticipation.findUnique({
    where: {
      studentId_menuSlotId: {
        studentId: user.id,
        menuSlotId,
      },
    },
  });

  if (existing?.status === ParticipationStatus.SERVED) {
    return NextResponse.json(
      { error: "Meal already served at counter" },
      { status: 400 }
    );
  }

  const targetStatus =
    action === "SKIP"
      ? ParticipationStatus.SKIPPED
      : ParticipationStatus.OPTED_IN;

  const month = slot.serviceDate.slice(0, 7);
  const dateCompact = slot.serviceDate.replace(/-/g, "").slice(4);
  const mealCode = slot.mealType.slice(0, 1);
  const suffix = user.rollNumber?.slice(-3) ?? user.id.slice(-4).toUpperCase();
  const generatedPassCode = `MH-${dateCompact}-${mealCode}-${suffix}`;
  const rebateDescription = `Meal rebate: ${slot.mealType} (${slot.serviceDate})`;

  const updated = await prisma.$transaction(async (tx) => {
    const participation = await tx.mealParticipation.upsert({
      where: {
        studentId_menuSlotId: {
          studentId: user.id,
          menuSlotId,
        },
      },
      update: {
        status: targetStatus,
        optedOutAt: targetStatus === ParticipationStatus.SKIPPED ? new Date() : null,
      },
      create: {
        studentId: user.id,
        menuSlotId,
        status: targetStatus,
        passCode: generatedPassCode,
        optedOutAt: targetStatus === ParticipationStatus.SKIPPED ? new Date() : null,
      },
    });

    if (targetStatus === ParticipationStatus.SKIPPED) {
      const existingCredit = await tx.ledgerEntry.findFirst({
        where: {
          studentId: user.id,
          type: LedgerType.REBATE_CREDIT,
          description: rebateDescription,
        },
      });
      if (!existingCredit) {
        await tx.ledgerEntry.create({
          data: {
            studentId: user.id,
            month,
            type: LedgerType.REBATE_CREDIT,
            description: rebateDescription,
            amount: -slot.rebateValue,
          },
        });
      }
    } else {
      await tx.ledgerEntry.deleteMany({
        where: {
          studentId: user.id,
          type: LedgerType.REBATE_CREDIT,
          description: rebateDescription,
        },
      });
    }

    return participation;
  });

    return NextResponse.json({ participation: updated });
  } catch (error) {
    console.error("Student participation error:", error);
    return NextResponse.json(
      { error: "Unable to update meal participation" },
      { status: 500 }
    );
  }
}
