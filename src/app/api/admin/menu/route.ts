import { NextResponse } from "next/server";
import { z } from "zod";
import { MealType, ParticipationStatus, Role } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const menuSchema = z.object({
  serviceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealType: z.nativeEnum(MealType),
  title: z.string().trim().min(3).max(120),
  items: z.array(z.string().trim().min(1)).min(1).max(12),
  servingWindow: z.string().trim().min(3).max(40),
  rebateValue: z.number().int().min(0).max(500),
  calories: z.number().int().min(50).max(3000),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = menuSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check all menu fields and provide at least one dish" },
      { status: 400 }
    );
  }

  const { serviceDate, mealType, title, items, servingWindow, rebateValue, calories } =
    parsed.data;

  const slot = await prisma.$transaction(async (tx) => {
    const upserted = await tx.menuSlot.upsert({
      where: {
        serviceDate_mealType: { serviceDate, mealType },
      },
      update: {
        title,
        items,
        servingWindow,
        rebateValue,
        calories,
      },
      create: {
        serviceDate,
        mealType,
        title,
        items,
        servingWindow,
        rebateValue,
        calories,
      },
    });

    // Ensure all active students have a participation pass for this slot
    const students = await tx.user.findMany({
      where: { role: Role.STUDENT },
      select: { id: true, rollNumber: true },
    });

    const dateCompact = serviceDate.replace(/-/g, "").slice(4);
    const mealCode = mealType.slice(0, 1);

    for (let i = 0; i < students.length; i++) {
      const s = students[i];
      const suffix = s.rollNumber?.slice(-3) ?? s.id.slice(-4).toUpperCase();
      const passCode = `MH-${dateCompact}-${mealCode}-${suffix}`;

      await tx.mealParticipation.upsert({
        where: {
          studentId_menuSlotId: {
            studentId: s.id,
            menuSlotId: upserted.id,
          },
        },
        update: {},
        create: {
          studentId: s.id,
          menuSlotId: upserted.id,
          status: ParticipationStatus.OPTED_IN,
          passCode,
        },
      });
    }

    return upserted;
  });

  return NextResponse.json({ slot });
}
