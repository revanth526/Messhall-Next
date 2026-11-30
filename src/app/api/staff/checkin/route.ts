import { NextResponse } from "next/server";
import { z } from "zod";
import { ParticipationStatus, Role } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MEAL_ORDER, toDateKey } from "@/lib/dates";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user || (user.role !== Role.STAFF && user.role !== Role.ADMIN)) {
    return NextResponse.json({ error: "Staff access required" }, { status: 403 });
  }

  const url = new URL(request.url);
  const serviceDate = url.searchParams.get("date") || toDateKey();

  const slots = await prisma.menuSlot.findMany({
    where: { serviceDate },
    include: {
      participations: {
        include: {
          student: {
            select: {
              id: true,
              name: true,
              rollNumber: true,
              hostelBlock: true,
              dietaryPref: true,
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      },
      prepLog: true,
    },
  });

  slots.sort((a, b) => MEAL_ORDER[a.mealType] - MEAL_ORDER[b.mealType]);

  const formatted = slots.map((slot) => {
    const expected = slot.participations.filter(
      (p) => p.status === ParticipationStatus.OPTED_IN || p.status === ParticipationStatus.SERVED
    ).length;
    const served = slot.participations.filter(
      (p) => p.status === ParticipationStatus.SERVED
    ).length;
    const skipped = slot.participations.filter(
      (p) => p.status === ParticipationStatus.SKIPPED
    ).length;

    return {
      id: slot.id,
      serviceDate: slot.serviceDate,
      mealType: slot.mealType,
      title: slot.title,
      items: slot.items,
      servingWindow: slot.servingWindow,
      counts: {
        expected,
        served,
        skipped,
        remaining: Math.max(0, expected - served),
      },
      prepLog: slot.prepLog,
      participations: slot.participations.map((p) => ({
        id: p.id,
        passCode: p.passCode,
        status: p.status,
        servedAt: p.servedAt,
        student: p.student,
      })),
    };
  });

  return NextResponse.json({ serviceDate, slots: formatted });
}

const verifySchema = z.object({
  menuSlotId: z.string().min(1),
  query: z.string().trim().min(2),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || (user.role !== Role.STAFF && user.role !== Role.ADMIN)) {
    return NextResponse.json({ error: "Staff access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a pass code or student roll number" },
      { status: 400 }
    );
  }

  const { menuSlotId, query } = parsed.data;
  const normalized = query.toUpperCase();

  const participation = await prisma.mealParticipation.findFirst({
    where: {
      menuSlotId,
      OR: [
        { passCode: { equals: normalized, mode: "insensitive" } },
        { student: { rollNumber: { equals: normalized, mode: "insensitive" } } },
      ],
    },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          rollNumber: true,
          hostelBlock: true,
          dietaryPref: true,
        },
      },
    },
  });

  if (!participation) {
    return NextResponse.json(
      { error: `No meal pass found matching "${query}" for this meal slot` },
      { status: 404 }
    );
  }

  if (participation.status === ParticipationStatus.SKIPPED) {
    return NextResponse.json(
      {
        error: `${participation.student.name} (${participation.student.rollNumber}) opted out of this meal for rebate`,
        status: "SKIPPED",
        student: participation.student,
      },
      { status: 409 }
    );
  }

  if (participation.status === ParticipationStatus.SERVED) {
    return NextResponse.json(
      {
        error: `${participation.student.name} (${participation.student.rollNumber}) was already checked in`,
        status: "ALREADY_SERVED",
        servedAt: participation.servedAt,
        student: participation.student,
      },
      { status: 409 }
    );
  }

  const updated = await prisma.mealParticipation.update({
    where: { id: participation.id },
    data: {
      status: ParticipationStatus.SERVED,
      servedAt: new Date(),
      verifiedById: user.id,
    },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          rollNumber: true,
          hostelBlock: true,
          dietaryPref: true,
        },
      },
    },
  });

  return NextResponse.json({
    verified: true,
    participation: {
      id: updated.id,
      passCode: updated.passCode,
      status: updated.status,
      servedAt: updated.servedAt,
      student: updated.student,
    },
  });
}
