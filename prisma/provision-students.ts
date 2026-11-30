import fs from "node:fs";
import path from "node:path";
import { DietaryPref, PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";

const prisma = new PrismaClient();

const studentInputSchema = z.object({
  rollNumber: z.string().trim().min(2).max(32),
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(120),
  password: z.string().min(8).optional(),
  hostelBlock: z.string().trim().optional(),
  roomNumber: z.string().trim().optional(),
  dietaryPref: z.nativeEnum(DietaryPref).default(DietaryPref.VEG),
  monthlyBaseFee: z.number().int().min(0).default(3600),
});

const studentListSchema = z.array(studentInputSchema);

async function main() {
  const filePath = process.env.STUDENTS_JSON_PATH;
  if (!filePath) {
    throw new Error(
      "Set STUDENTS_JSON_PATH to a JSON file containing student records."
    );
  }

  const resolved = path.resolve(filePath);
  const raw = fs.readFileSync(resolved, "utf8");
  const parsed = studentListSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    throw new Error("Invalid student import JSON format.");
  }

  let created = 0;
  let skipped = 0;

  for (const item of parsed.data) {
    const rollNumber = item.rollNumber.toUpperCase();
    const email = item.email.toLowerCase();

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ rollNumber }, { email }],
      },
      select: { id: true, rollNumber: true, email: true },
    });

    if (existing) {
      skipped++;
      console.log(`[exists] ${rollNumber} (${email}) preserved.`);
      continue;
    }

    if (!item.password) {
      throw new Error(
        `Initial password (min 8 chars) is required for new student ${rollNumber}.`
      );
    }

    const passwordHash = await bcrypt.hash(item.password, 10);
    await prisma.user.create({
      data: {
        rollNumber,
        email,
        name: item.name,
        passwordHash,
        role: Role.STUDENT,
        hostelBlock: item.hostelBlock ?? null,
        roomNumber: item.roomNumber ?? null,
        dietaryPref: item.dietaryPref,
        monthlyBaseFee: item.monthlyBaseFee,
      },
    });
    created++;
    console.log(`[created] Student ${rollNumber} provisioned.`);
  }

  console.log(`Student provisioning complete: created=${created}, existing=${skipped}`);
}

main()
  .catch((err) => {
    console.error(
      "Student provisioning failed:",
      err instanceof Error ? err.message : err
    );
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
