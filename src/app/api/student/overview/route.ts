import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDaysToKey, MEAL_ORDER, toDateKey, toMonthKey } from "@/lib/dates";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const today = toDateKey();
    const startDate = addDaysToKey(today, -3);
    const endDate = addDaysToKey(today, 6);
    const currentMonth = toMonthKey();

    const slots = await prisma.menuSlot.findMany({
      where: {
        serviceDate: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        participations: {
          where: { studentId: user.id },
        },
        feedbacks: {
          where: { studentId: user.id },
        },
      },
      orderBy: [{ serviceDate: "asc" }],
    });

    // Sort by date then meal order
    slots.sort((a, b) => {
      if (a.serviceDate !== b.serviceDate) {
        return a.serviceDate.localeCompare(b.serviceDate);
      }
      return MEAL_ORDER[a.mealType] - MEAL_ORDER[b.mealType];
    });

    const ledgerEntries = await prisma.ledgerEntry.findMany({
      where: {
        studentId: user.id,
        month: currentMonth,
      },
      orderBy: { createdAt: "desc" },
    });

    const netPayable = ledgerEntries.reduce((sum, entry) => sum + entry.amount, 0);
    const totalRebates = ledgerEntries
      .filter((e) => e.type === "REBATE_CREDIT")
      .reduce((sum, e) => sum + Math.abs(e.amount), 0);

    return NextResponse.json({
      user,
      today,
      currentMonth,
      slots: slots.map((s) => ({
        id: s.id,
        serviceDate: s.serviceDate,
        mealType: s.mealType,
        title: s.title,
        items: s.items,
        servingWindow: s.servingWindow,
        rebateValue: s.rebateValue,
        calories: s.calories,
        participation: s.participations[0] ?? null,
        feedback: s.feedbacks[0] ?? null,
      })),
      ledger: {
        month: currentMonth,
        netPayable,
        totalRebates,
        entries: ledgerEntries,
      },
    });
  } catch (error) {
    console.error("Student overview error:", error);
    return NextResponse.json(
      { error: "Unable to load student dining overview" },
      { status: 500 }
    );
  }
}
