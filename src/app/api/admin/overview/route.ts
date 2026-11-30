import { NextResponse } from "next/server";
import { ParticipationStatus, Role } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDaysToKey, MEAL_ORDER, toDateKey, toMonthKey } from "@/lib/dates";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const today = toDateKey();
  const startHistory = addDaysToKey(today, -5);
  const endHorizon = addDaysToKey(today, 6);
  const currentMonth = toMonthKey();

  const [slots, totalStudents, feedbacks, ledgerSummary] = await Promise.all([
    prisma.menuSlot.findMany({
      where: {
        serviceDate: { gte: startHistory, lte: endHorizon },
      },
      include: {
        participations: {
          select: { status: true },
        },
        prepLog: true,
      },
    }),
    prisma.user.count({ where: { role: Role.STUDENT } }),
    prisma.feedbackEntry.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        student: { select: { name: true, rollNumber: true, hostelBlock: true } },
        menuSlot: { select: { serviceDate: true, mealType: true, title: true } },
      },
    }),
    prisma.ledgerEntry.findMany({
      where: { month: currentMonth },
      select: { type: true, amount: true },
    }),
  ]);

  slots.sort((a, b) => {
    if (a.serviceDate !== b.serviceDate) {
      return a.serviceDate.localeCompare(b.serviceDate);
    }
    return MEAL_ORDER[a.mealType] - MEAL_ORDER[b.mealType];
  });

  // Aggregate daily attendance & wastage for chart (past 5 days + today)
  const dailyMap = new Map<
    string,
    { date: string; optedIn: number; served: number; skipped: number; wastageKg: number }
  >();

  for (const slot of slots) {
    if (slot.serviceDate > today) continue;
    const current = dailyMap.get(slot.serviceDate) ?? {
      date: slot.serviceDate,
      optedIn: 0,
      served: 0,
      skipped: 0,
      wastageKg: 0,
    };

    for (const p of slot.participations) {
      if (p.status === ParticipationStatus.SERVED) {
        current.served += 1;
        current.optedIn += 1;
      } else if (p.status === ParticipationStatus.OPTED_IN) {
        current.optedIn += 1;
      } else if (p.status === ParticipationStatus.SKIPPED) {
        current.skipped += 1;
      }
    }
    if (slot.prepLog) {
      current.wastageKg = Number((current.wastageKg + slot.prepLog.wastageKg).toFixed(1));
    }
    dailyMap.set(slot.serviceDate, current);
  }

  const dailySeries = Array.from(dailyMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const totalBilled = ledgerSummary
    .filter((e) => e.amount > 0)
    .reduce((acc, e) => acc + e.amount, 0);
  const totalRebates = ledgerSummary
    .filter((e) => e.amount < 0)
    .reduce((acc, e) => acc + Math.abs(e.amount), 0);

  const totalServedInPeriod = dailySeries.reduce((sum, d) => sum + d.served, 0);
  const totalExpectedInPeriod = dailySeries.reduce((sum, d) => sum + d.optedIn, 0);
  const totalWastageKg = Number(
    dailySeries.reduce((sum, d) => sum + d.wastageKg, 0).toFixed(1)
  );

  const avgRating =
    feedbacks.length > 0
      ? Number(
          (
            feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length
          ).toFixed(1)
        )
      : null;

  return NextResponse.json({
    today,
    currentMonth,
    metrics: {
      totalStudents,
      totalServedInPeriod,
      totalExpectedInPeriod,
      totalWastageKg,
      totalBilled,
      totalRebates,
      avgRating,
    },
    dailySeries,
    slots: slots.map((s) => ({
      id: s.id,
      serviceDate: s.serviceDate,
      mealType: s.mealType,
      title: s.title,
      items: s.items,
      servingWindow: s.servingWindow,
      rebateValue: s.rebateValue,
      calories: s.calories,
      optedInCount: s.participations.filter(
        (p) => p.status !== ParticipationStatus.SKIPPED
      ).length,
      servedCount: s.participations.filter(
        (p) => p.status === ParticipationStatus.SERVED
      ).length,
      skippedCount: s.participations.filter(
        (p) => p.status === ParticipationStatus.SKIPPED
      ).length,
    })),
    feedbacks,
  });
}
