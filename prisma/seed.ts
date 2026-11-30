import { PrismaClient, Role, MealType, DietaryPref, ParticipationStatus, LedgerType, WastageLevel } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(base: Date, offset: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + offset);
  return copy;
}

const WEEKLY_MENU_TEMPLATES: Record<
  number,
  Record<MealType, { title: string; items: string[]; calories: number; rebate: number; window: string }>
> = {
  0: {
    BREAKFAST: {
      title: "Sunday Morning Masala & Filter Coffee",
      items: ["Masala Dosa", "Sambar", "Coconut Chutney", "Boiled Eggs", "Filter Coffee"],
      calories: 620,
      rebate: 40,
      window: "08:00 – 10:00",
    },
    LUNCH: {
      title: "Sunday Feast & Biryani",
      items: ["Hyderabadi Veg Biryani", "Chicken Curry (Counter B)", "Mirchi Ka Salan", "Boondi Raita", "Gulab Jamun"],
      calories: 880,
      rebate: 65,
      window: "12:30 – 14:30",
    },
    SNACKS: {
      title: "Evening Samosa & Chai",
      items: ["Punjabi Samosa", "Tamarind Chutney", "Ginger Chai"],
      calories: 340,
      rebate: 25,
      window: "17:00 – 18:15",
    },
    DINNER: {
      title: "Light Khichdi & Phulka",
      items: ["Moong Dal Khichdi", "Phulka", "Aloo Gobi", "Curd", "Papad"],
      calories: 610,
      rebate: 55,
      window: "19:30 – 21:30",
    },
  },
  1: {
    BREAKFAST: {
      title: "Idli Vada & Sprouts",
      items: ["Steamed Idli", "Medu Vada", "Tiffin Sambar", "Mixed Sprouts", "Tea / Milk"],
      calories: 540,
      rebate: 40,
      window: "07:30 – 09:30",
    },
    LUNCH: {
      title: "North Indian Thali",
      items: ["Rajma Masala", "Jeera Rice", "Whole Wheat Roti", "Bhindi Fry", "Buttermilk"],
      calories: 760,
      rebate: 55,
      window: "12:15 – 14:15",
    },
    SNACKS: {
      title: "Bread Pakora & Coffee",
      items: ["Bread Pakora", "Mint Chutney", "Hot Coffee"],
      calories: 320,
      rebate: 25,
      window: "16:45 – 18:00",
    },
    DINNER: {
      title: "Paneer Butter Masala & Dal",
      items: ["Paneer Butter Masala", "Dal Tadka", "Tandoori Roti", "Steamed Rice", "Kachumber Salad"],
      calories: 790,
      rebate: 55,
      window: "19:30 – 21:30",
    },
  },
  2: {
    BREAKFAST: {
      title: "Aloo Paratha & Curd",
      items: ["Aloo Paratha", "Plain Curd", "Mango Pickle", "Banana", "Masala Chai"],
      calories: 640,
      rebate: 40,
      window: "07:30 – 09:30",
    },
    LUNCH: {
      title: "South Indian Meals",
      items: ["Steamed Rice", "Drumstick Sambar", "Tomato Rasam", "Cabbage Poriyal", "Appalam"],
      calories: 720,
      rebate: 55,
      window: "12:15 – 14:15",
    },
    SNACKS: {
      title: "Vada Pav & Lemon Tea",
      items: ["Mumbai Vada Pav", "Dry Garlic Chutney", "Lemon Tea"],
      calories: 350,
      rebate: 25,
      window: "16:45 – 18:00",
    },
    DINNER: {
      title: "Chana Masala & Poori",
      items: ["Pindi Chana", "Whole Wheat Poori", "Jeera Pulao", "Boondi Raita"],
      calories: 770,
      rebate: 55,
      window: "19:30 – 21:30",
    },
  },
  3: {
    BREAKFAST: {
      title: "Poha, Jalebi & Omelette",
      items: ["Kanda Poha", "Sev", "Egg Omelette (Counter B)", "Warm Milk", "Filter Coffee"],
      calories: 560,
      rebate: 40,
      window: "07:30 – 09:30",
    },
    LUNCH: {
      title: "Kadhi Pakora & Rice",
      items: ["Punjabi Kadhi Pakora", "Steamed Basmati Rice", "Aloo Jeera", "Roti", "Onion Salad"],
      calories: 750,
      rebate: 55,
      window: "12:15 – 14:15",
    },
    SNACKS: {
      title: "Sweet Corn & Biscuits",
      items: ["Butter Masala Corn", "Oat Biscuits", "Ginger Tea"],
      calories: 280,
      rebate: 25,
      window: "16:45 – 18:00",
    },
    DINNER: {
      title: "Egg Curry / Palak Paneer",
      items: ["Palak Paneer", "Egg Curry (Counter B)", "Dal Fry", "Phulka", "Rice"],
      calories: 780,
      rebate: 55,
      window: "19:30 – 21:30",
    },
  },
  4: {
    BREAKFAST: {
      title: "Uttapam & Fresh Fruit",
      items: ["Onion Tomato Uttapam", "Groundnut Chutney", "Sambar", "Papaya Cubes", "Tea"],
      calories: 550,
      rebate: 40,
      window: "07:30 – 09:30",
    },
    LUNCH: {
      title: "Chole Bhature / Rice Bowl",
      items: ["Amritsari Chole", "Whole Wheat Bhatura", "Steamed Rice", "Mint Raita", "Pickled Onions"],
      calories: 820,
      rebate: 55,
      window: "12:15 – 14:15",
    },
    SNACKS: {
      title: "Kachori & Tamarind Dip",
      items: ["Dal Kachori", "Sweet Chutney", "Filter Coffee"],
      calories: 360,
      rebate: 25,
      window: "16:45 – 18:00",
    },
    DINNER: {
      title: "Mix Veg & Dal Makhani",
      items: ["Dal Makhani", "Seasonal Mix Veg", "Butter Roti", "Pulao", "Fruit Custard"],
      calories: 810,
      rebate: 55,
      window: "19:30 – 21:30",
    },
  },
  5: {
    BREAKFAST: {
      title: "Upma, Bread Toast & Eggs",
      items: ["Rava Upma", "Multigrain Toast & Butter", "Scrambled Eggs", "Banana", "Coffee"],
      calories: 580,
      rebate: 40,
      window: "07:30 – 09:30",
    },
    LUNCH: {
      title: "Dal Fry, Baingan & Curd Rice",
      items: ["Yellow Dal Fry", "Baingan Bharta", "Curd Rice", "Phulka", "Lime Pickle"],
      calories: 710,
      rebate: 55,
      window: "12:15 – 14:15",
    },
    SNACKS: {
      title: "Bhel Puri & Iced Tea",
      items: ["Bhel Puri", "Sev & Coriander", "Masala Chai"],
      calories: 290,
      rebate: 25,
      window: "16:45 – 18:00",
    },
    DINNER: {
      title: "Hakka Noodles & Manchurian",
      items: ["Veg Hakka Noodles", "Gobi Manchurian", "Clear Vegetable Soup", "Fried Rice"],
      calories: 760,
      rebate: 55,
      window: "19:30 – 21:30",
    },
  },
  6: {
    BREAKFAST: {
      title: "Chole Kulche & Lassi",
      items: ["Matar Chole", "Baked Kulcha", "Sweet Lassi", "Tea / Coffee"],
      calories: 630,
      rebate: 40,
      window: "08:00 – 10:00",
    },
    LUNCH: {
      title: "Sambhar Rice & Aloo Roast",
      items: ["Bisibele Bath", "Kara Boondi", "Curd", "Roasted Baby Potatoes", "Papad"],
      calories: 740,
      rebate: 55,
      window: "12:30 – 14:30",
    },
    SNACKS: {
      title: "Onion Pakoda & Chai",
      items: ["Kanda Bhajiya", "Green Chutney", "Assam Tea"],
      calories: 330,
      rebate: 25,
      window: "17:00 – 18:15",
    },
    DINNER: {
      title: "Kadai Paneer & Jeera Rice",
      items: ["Kadai Paneer", "Masoor Dal", "Tandoori Roti", "Jeera Rice", "Rice Kheer"],
      calories: 800,
      rebate: 55,
      window: "19:30 – 21:30",
    },
  },
};

async function main() {
  console.log("Seeding Messhall PostgreSQL database...");

  const passwordHash = await bcrypt.hash("messhall123", 10);

  // 1. Create Demo & Realistic Users
  const admin = await prisma.user.upsert({
    where: { email: "admin@messhall.edu" },
    update: {},
    create: {
      email: "admin@messhall.edu",
      passwordHash,
      name: "Meera Krishnan",
      role: Role.ADMIN,
      hostelBlock: "Central Dining Office",
      monthlyBaseFee: 0,
    },
  });

  const staff = await prisma.user.upsert({
    where: { email: "staff@messhall.edu" },
    update: {},
    create: {
      email: "staff@messhall.edu",
      passwordHash,
      name: "Ramesh Nair",
      role: Role.STAFF,
      hostelBlock: "Main Kitchen Counter A",
      monthlyBaseFee: 0,
    },
  });

  const studentProfiles = [
    { email: "student@messhall.edu", name: "Aarav Deshmukh", rollNumber: "24CS041", hostelBlock: "Kaveri Block", roomNumber: "214", dietaryPref: DietaryPref.VEG },
    { email: "ananya.rao@messhall.edu", name: "Ananya Rao", rollNumber: "24EC019", hostelBlock: "Narmada Block", roomNumber: "108", dietaryPref: DietaryPref.VEG },
    { email: "kabir.sharma@messhall.edu", name: "Kabir Sharma", rollNumber: "23ME072", hostelBlock: "Kaveri Block", roomNumber: "305", dietaryPref: DietaryPref.NON_VEG },
    { email: "priya.patel@messhall.edu", name: "Priya Patel", rollNumber: "24CS088", hostelBlock: "Narmada Block", roomNumber: "219", dietaryPref: DietaryPref.JAIN },
    { email: "rohan.verma@messhall.edu", name: "Rohan Verma", rollNumber: "23EE034", hostelBlock: "Godavari Block", roomNumber: "412", dietaryPref: DietaryPref.NON_VEG },
    { email: "diya.menon@messhall.edu", name: "Diya Menon", rollNumber: "25BT012", hostelBlock: "Narmada Block", roomNumber: "115", dietaryPref: DietaryPref.VEG },
  ];

  const students = [];
  for (const s of studentProfiles) {
    const created = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: {
        ...s,
        passwordHash,
        role: Role.STUDENT,
        monthlyBaseFee: 3600,
      },
    });
    students.push(created);
  }

  // 2. Seed MenuSlots for past 5 days, today, and next 6 days (12 days total)
  const today = new Date();
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const mealTypes: MealType[] = [MealType.BREAKFAST, MealType.LUNCH, MealType.SNACKS, MealType.DINNER];

  const allSlots = [];
  for (let offset = -5; offset <= 6; offset++) {
    const d = addDays(today, offset);
    const serviceDate = formatDate(d);
    const dayOfWeek = d.getDay();
    const template = WEEKLY_MENU_TEMPLATES[dayOfWeek];

    for (const mealType of mealTypes) {
      const mealDef = template[mealType];
      const slot = await prisma.menuSlot.upsert({
        where: {
          serviceDate_mealType: {
            serviceDate,
            mealType,
          },
        },
        update: {},
        create: {
          serviceDate,
          mealType,
          title: mealDef.title,
          items: mealDef.items,
          servingWindow: mealDef.window,
          rebateValue: mealDef.rebate,
          calories: mealDef.calories,
        },
      });
      allSlots.push({ slot, offset });
    }
  }

  // 3. Seed Participations & PrepLogs realistically
  const todayStr = formatDate(today);
  for (const { slot, offset } of allSlots) {
    const isPast = offset < 0;
    const isTodayBreakfast = offset === 0 && slot.mealType === MealType.BREAKFAST;

    let servedCount = 0;
    for (let idx = 0; idx < students.length; idx++) {
      const student = students[idx];
      const dateCompact = slot.serviceDate.replace(/-/g, "").slice(4);
      const mealCode = slot.mealType.slice(0, 1);
      const rollSuffix = student.rollNumber?.slice(-3) ?? String(idx + 10);
      const passCode = `MH-${dateCompact}-${mealCode}-${rollSuffix}`;

      let status: ParticipationStatus = ParticipationStatus.OPTED_IN;
      let servedAt: Date | null = null;
      let optedOutAt: Date | null = null;
      let verifiedById: string | null = null;

      if (isPast || isTodayBreakfast) {
        // Deterministic realistic attendance pattern
        const skipped = (idx + Math.abs(offset) + mealTypes.indexOf(slot.mealType)) % 5 === 0;
        if (skipped) {
          status = ParticipationStatus.SKIPPED;
          optedOutAt = new Date();
        } else {
          status = ParticipationStatus.SERVED;
          servedAt = new Date();
          verifiedById = staff.id;
          servedCount++;
        }
      } else if (offset === 1 && idx === 0 && slot.mealType === MealType.DINNER) {
        status = ParticipationStatus.SKIPPED;
        optedOutAt = new Date();
      }

      await prisma.mealParticipation.upsert({
        where: {
          studentId_menuSlotId: {
            studentId: student.id,
            menuSlotId: slot.id,
          },
        },
        update: {},
        create: {
          studentId: student.id,
          menuSlotId: slot.id,
          status,
          passCode,
          servedAt,
          optedOutAt,
          verifiedById,
        },
      });
    }

    if (isPast || isTodayBreakfast) {
      await prisma.kitchenPrepLog.upsert({
        where: { menuSlotId: slot.id },
        update: {},
        create: {
          menuSlotId: slot.id,
          prepared: students.length,
          wastageKg: Number(((students.length - servedCount) * 0.28 + 0.4).toFixed(1)),
          notes: slot.serviceDate === todayStr ? "Morning service completed smoothly" : "Standard batch prepared",
          loggedById: staff.id,
        },
      });
    }
  }

  // 4. Seed Ledger Entries for current month
  for (const student of students) {
    const existingFee = await prisma.ledgerEntry.findFirst({
      where: {
        studentId: student.id,
        month: currentMonth,
        type: LedgerType.MONTHLY_FEE,
      },
    });

    if (!existingFee) {
      await prisma.ledgerEntry.create({
        data: {
          studentId: student.id,
          month: currentMonth,
          type: LedgerType.MONTHLY_FEE,
          description: `Monthly Mess Subscription (${currentMonth})`,
          amount: student.monthlyBaseFee,
        },
      });

      const skippedMeals = await prisma.mealParticipation.findMany({
        where: {
          studentId: student.id,
          status: ParticipationStatus.SKIPPED,
        },
        include: { menuSlot: true },
      });

      for (const skipped of skippedMeals) {
        await prisma.ledgerEntry.create({
          data: {
            studentId: student.id,
            month: currentMonth,
            type: LedgerType.REBATE_CREDIT,
            description: `Meal rebate: ${skipped.menuSlot.mealType} (${skipped.menuSlot.serviceDate})`,
            amount: -skipped.menuSlot.rebateValue,
          },
        });
      }
    }
  }

  // 5. Seed real Feedback Entries for past meals
  const pastSlots = allSlots.filter((s) => s.offset === -1 || s.offset === -2).slice(0, 4);
  const sampleComments = [
    "Sambar had great consistency today and dosas were crisp at 8:30 AM.",
    "Rice was slightly overcooked on Counter A, rajma seasoning was spot on.",
    "Portion sizes were balanced; almost zero plate waste at our table.",
    "Filter coffee temperature was ideal. Appreciate the extra fruit option.",
  ];

  for (let i = 0; i < pastSlots.length; i++) {
    const slot = pastSlots[i].slot;
    const student = students[i % students.length];
    await prisma.feedbackEntry.upsert({
      where: {
        studentId_menuSlotId: {
          studentId: student.id,
          menuSlotId: slot.id,
        },
      },
      update: {},
      create: {
        studentId: student.id,
        menuSlotId: slot.id,
        rating: i === 1 ? 4 : 5,
        comment: sampleComments[i],
        wastageLevel: i === 1 ? WastageLevel.MODERATE : WastageLevel.LOW,
      },
    });
  }

  console.log(`Seeded admin (${admin.email}), staff (${staff.email}), ${students.length} students, and ${allSlots.length} menu slots.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
