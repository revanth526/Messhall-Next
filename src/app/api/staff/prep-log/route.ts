import { NextResponse } from "next/server";
import { z } from "zod";
import { Role } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const prepSchema = z.object({
  menuSlotId: z.string().min(1),
  prepared: z.number().int().min(0).max(5000),
  wastageKg: z.number().min(0).max(1000),
  notes: z.string().trim().max(300).optional(),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || (user.role !== Role.STAFF && user.role !== Role.ADMIN)) {
    return NextResponse.json({ error: "Staff access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = prepSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide valid batch count and wastage weight" },
      { status: 400 }
    );
  }

  const { menuSlotId, prepared, wastageKg, notes } = parsed.data;

  const log = await prisma.kitchenPrepLog.upsert({
    where: { menuSlotId },
    update: {
      prepared,
      wastageKg,
      notes: notes || null,
      loggedById: user.id,
    },
    create: {
      menuSlotId,
      prepared,
      wastageKg,
      notes: notes || null,
      loggedById: user.id,
    },
  });

  return NextResponse.json({ prepLog: log });
}
