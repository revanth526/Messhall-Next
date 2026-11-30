import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

interface ProvisionTarget {
  emailEnv: string;
  passwordEnv: string;
  defaultName: string;
  role: Role;
  hostelBlock: string;
}

const TARGETS: ProvisionTarget[] = [
  {
    emailEnv: "ADMIN_EMAIL",
    passwordEnv: "ADMIN_INITIAL_PASSWORD",
    defaultName: "Revanth Admin",
    role: Role.ADMIN,
    hostelBlock: "Central Dining Office",
  },
  {
    emailEnv: "STAFF_EMAIL",
    passwordEnv: "STAFF_INITIAL_PASSWORD",
    defaultName: "Ajay Kitchen Staff",
    role: Role.STAFF,
    hostelBlock: "Main Kitchen Counter A",
  },
];

async function provisionAccount(target: ProvisionTarget) {
  const email = process.env[target.emailEnv]?.trim().toLowerCase();
  const initialPassword = process.env[target.passwordEnv];

  if (!email) {
    console.log(`[skip] ${target.emailEnv} is not set.`);
    return;
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, role: true },
  });

  if (existing) {
    if (existing.role !== target.role) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: target.role, hostelBlock: target.hostelBlock },
      });
      console.log(
        `[updated] ${existing.email} role synchronized to ${target.role} (password preserved).`
      );
    } else {
      console.log(
        `[exists] ${existing.email} (${existing.role}) already provisioned; password preserved.`
      );
    }
    return;
  }

  if (!initialPassword || initialPassword.length < 8) {
    throw new Error(
      `${target.passwordEnv} must be set (min 8 characters) to create ${email}.`
    );
  }

  const passwordHash = await bcrypt.hash(initialPassword, 10);

  await prisma.user.create({
    data: {
      email,
      passwordHash,
      name: target.defaultName,
      role: target.role,
      hostelBlock: target.hostelBlock,
      monthlyBaseFee: 0,
    },
  });

  console.log(`[created] Provisioned ${target.role} account for ${email}.`);
}

async function main() {
  for (const target of TARGETS) {
    await provisionAccount(target);
  }
}

main()
  .catch((err) => {
    console.error("Provisioning failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
