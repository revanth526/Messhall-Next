import { MealType } from "@prisma/client";

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function toMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function addDaysToKey(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function formatDisplayDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export const MEAL_ORDER: Record<MealType, number> = {
  BREAKFAST: 1,
  LUNCH: 2,
  SNACKS: 3,
  DINNER: 4,
};

export const MEAL_LABELS: Record<MealType, string> = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  SNACKS: "Snacks",
  DINNER: "Dinner",
};

export function formatCurrencyINR(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(abs);
  return amount < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

/**
 * Build a unique, human-readable meal pass code per student and meal slot.
 */
export function buildMealPassCode(
  serviceDate: string,
  mealType: MealType,
  rollNumber: string | null | undefined,
  userId: string
): string {
  const dateCompact = serviceDate.replace(/-/g, "").slice(2);
  const mealCode = mealType.slice(0, 1);
  const cleanRoll = rollNumber
    ? rollNumber.replace(/[^A-Za-z0-9]/g, "").toUpperCase()
    : "";
  const identifier = cleanRoll || userId.slice(-6).toUpperCase();
  return `MH-${dateCompact}-${mealCode}-${identifier}`;
}
