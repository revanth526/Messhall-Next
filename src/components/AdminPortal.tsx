"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { AppShell, NavItem } from "./AppShell";
import { RevealSection } from "./RevealSection";
import { formatCurrencyINR, formatDisplayDate, MEAL_LABELS } from "@/lib/dates";
import { safeFetchJson } from "@/lib/http";

interface DailyPoint {
  date: string;
  optedIn: number;
  served: number;
  skipped: number;
  wastageKg: number;
}

interface AdminSlot {
  id: string;
  serviceDate: string;
  mealType: "BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER";
  title: string;
  items: string[];
  servingWindow: string;
  rebateValue: number;
  calories: number;
  optedInCount: number;
  servedCount: number;
  skippedCount: number;
}

interface AdminFeedback {
  id: string;
  rating: number;
  comment: string;
  wastageLevel: "LOW" | "MODERATE" | "HIGH";
  createdAt: string;
  student: { name: string; rollNumber: string | null; hostelBlock: string | null };
  menuSlot: { serviceDate: string; mealType: "BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER"; title: string };
}

interface AdminData {
  today: string;
  currentMonth: string;
  metrics: {
    totalStudents: number;
    totalServedInPeriod: number;
    totalExpectedInPeriod: number;
    totalWastageKg: number;
    totalBilled: number;
    totalRebates: number;
    avgRating: number | null;
  };
  dailySeries: DailyPoint[];
  slots: AdminSlot[];
  feedbacks: AdminFeedback[];
}

interface ApprovedStudentItem {
  id: string;
  rollNumber: string;
  email: string;
  fullName: string | null;
  hostelBlock: string | null;
  registered: boolean;
}

const ADMIN_NAV: NavItem[] = [
  { label: "Operations overview", href: "/admin", icon: "analytics" },
  { label: "Menu schedule", href: "/admin#menu-manager", icon: "schedule" },
  { label: "Student eligibility", href: "/admin#student-eligibility", icon: "pass" },
  { label: "Feedback log", href: "/admin#feedback-stream", icon: "feedback" },
  { label: "Counter check-in", href: "/staff", icon: "checkin" },
];

export function AdminPortal({
  initialUser,
}: {
  initialUser: {
    name: string;
    email: string;
    role: "STUDENT" | "STAFF" | "ADMIN";
    rollNumber?: string | null;
    hostelBlock?: string | null;
  };
}) {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredDay, setHoveredDay] = useState<DailyPoint | null>(null);

  // Menu publisher form
  const [serviceDate, setServiceDate] = useState("");
  const [mealType, setMealType] = useState<"BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER">("LUNCH");
  const [title, setTitle] = useState("");
  const [itemsText, setItemsText] = useState("");
  const [servingWindow, setServingWindow] = useState("12:15 – 14:15");
  const [rebateValue, setRebateValue] = useState("55");
  const [calories, setCalories] = useState("740");
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Approved student eligibility
  const [approvedStudents, setApprovedStudents] = useState<ApprovedStudentItem[]>([]);
  const [appRoll, setAppRoll] = useState("");
  const [appEmail, setAppEmail] = useState("");
  const [appName, setAppName] = useState("");
  const [appBlock, setAppBlock] = useState("Kaveri Block");
  const [appNotice, setAppNotice] = useState<string | null>(null);
  const [appError, setAppError] = useState<string | null>(null);

  const loadAdmin = useCallback(async () => {
    const [result, studentsRes] = await Promise.all([
      safeFetchJson<AdminData>("/api/admin/overview"),
      safeFetchJson<{ approvedStudents: ApprovedStudentItem[] }>("/api/admin/students"),
    ]);
    if (!result.ok || !result.data) {
      setErrorMsg(result.error || "Unable to load admin operations overview");
      setLoading(false);
      return;
    }

    const json = result.data;
    setData(json);
    setServiceDate((prev) => prev || json.today);
    if (json.dailySeries.length > 0) {
      setHoveredDay((prev) => prev ?? json.dailySeries[json.dailySeries.length - 1]);
    }
    if (studentsRes.ok && studentsRes.data) {
      setApprovedStudents(studentsRes.data.approvedStudents);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  async function handlePublishMenu(e: React.FormEvent) {
    e.preventDefault();
    setSaveNotice(null);
    setErrorMsg(null);

    const items = itemsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const result = await safeFetchJson("/api/admin/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        serviceDate,
        mealType,
        title,
        items,
        servingWindow,
        rebateValue: Number(rebateValue) || 45,
        calories: Number(calories) || 700,
      }),
    });

    if (!result.ok) {
      setErrorMsg(result.error || "Failed to publish menu slot");
      return;
    }

    setTitle("");
    setItemsText("");
    setSaveNotice(`Published ${MEAL_LABELS[mealType]} for ${serviceDate}`);
    await loadAdmin();
  }

  async function handleApproveStudent(e: React.FormEvent) {
    e.preventDefault();
    setAppNotice(null);
    setAppError(null);

    const res = await safeFetchJson<{ approvedStudent: ApprovedStudentItem }>(
      "/api/admin/students",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rollNumber: appRoll,
          email: appEmail,
          fullName: appName || undefined,
          hostelBlock: appBlock || undefined,
        }),
      }
    );

    if (!res.ok) {
      setAppError(res.error || "Unable to approve student");
      return;
    }

    setAppRoll("");
    setAppEmail("");
    setAppName("");
    setAppNotice(`Approved ${res.data?.approvedStudent.rollNumber} for registration`);
    await loadAdmin();
  }

  const maxChartVal = Math.max(
    1,
    ...(data?.dailySeries.map((d) => Math.max(d.optedIn, d.served)) ?? [10])
  );

  return (
    <AppShell
      user={initialUser}
      sectionLabel="Dining administration"
      navItems={ADMIN_NAV}
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[12px] text-[#7b7266]">
            Central Dining Office · {data?.currentMonth || "Current cycle"}
          </div>
          <h1 className="mt-1 font-serif text-[32px] leading-[1.15] font-normal text-[#1f1b16]">
            Dining hall operations &amp; ledger
          </h1>
        </div>
        {data?.metrics.avgRating !== null && data?.metrics.avgRating !== undefined && (
          <div className="inline-flex items-center gap-2 rounded-[8px] border bg-[#fdfbf7] px-3.5 py-2 text-[13px]">
            <Star className="h-4 w-4 fill-[#b84a27] text-[#b84a27]" strokeWidth={1.5} />
            <span className="font-mono font-medium tabular-nums">
              {data.metrics.avgRating} / 5.0
            </span>
            <span className="text-[#7b7266]">recent meal rating</span>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="mt-4 rounded-[8px] border border-[#dc2626]/20 bg-[#dc2626]/8 px-4 py-2.5 text-[13px] text-[#dc2626]">
          {errorMsg}
        </div>
      )}

      {loading || !data ? (
        <div className="mt-8 h-72 rounded-[12px] border bg-[#fdfbf7]" />
      ) : (
        <>
          {/* 4 Compact Stat Cards (Numbers only, zero decorative sparklines) */}
          <RevealSection className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="shadow-card card-lift rounded-[12px] border bg-[#fdfbf7] p-5">
              <div className="text-[12px] text-[#7b7266]">Registered students</div>
              <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-[#1f1b16]">
                {data.metrics.totalStudents}
              </div>
              <div className="mt-2 text-[12px] text-[#5e554a]">
                Active meal pass holders
              </div>
            </div>

            <div className="shadow-card card-lift rounded-[12px] border bg-[#fdfbf7] p-5">
              <div className="text-[12px] text-[#7b7266]">Meals served (6d)</div>
              <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-[#1f1b16]">
                {data.metrics.totalServedInPeriod}
              </div>
              <div className="mt-2 text-[12px] text-[#5e554a]">
                of {data.metrics.totalExpectedInPeriod} opted-in passes
              </div>
            </div>

            <div className="shadow-card card-lift rounded-[12px] border bg-[#fdfbf7] p-5">
              <div className="text-[12px] text-[#7b7266]">Measured wastage (6d)</div>
              <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-[#b84a27]">
                {data.metrics.totalWastageKg} kg
              </div>
              <div className="mt-2 text-[12px] text-[#5e554a]">
                From kitchen prep logs
              </div>
            </div>

            <div className="shadow-card card-lift rounded-[12px] border bg-[#fdfbf7] p-5">
              <div className="text-[12px] text-[#7b7266]">Rebates credited</div>
              <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-[#15803d]">
                {formatCurrencyINR(data.metrics.totalRebates)}
              </div>
              <div className="mt-2 text-[12px] text-[#5e554a]">
                of {formatCurrencyINR(data.metrics.totalBilled)} billed
              </div>
            </div>
          </RevealSection>

          {/* Dominant Chart (8 cols) + Feedback Stream (4 cols) */}
          <RevealSection className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Dominant Chart */}
            <div className="shadow-card rounded-[12px] border bg-[#fdfbf7] p-6 lg:col-span-8">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-[16px] font-medium text-[#1f1b16]">
                    Daily attendance vs. opted-in headcount
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#7b7266]">
                    Comparing committed passes against verified counter check-ins
                  </p>
                </div>

                <div className="flex items-center gap-4 text-[12px] text-[#5e554a]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-[2px] bg-[#dfd6c7]" />
                    <span>Opted in</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-[2px] bg-[#b84a27]" />
                    <span>Served</span>
                  </span>
                </div>
              </div>

              {/* Clean Custom SVG Bar Comparison Chart */}
              <div className="mt-6">
                <div className="grid grid-cols-6 items-end gap-4 border-b pb-3 pt-4" style={{ height: 240 }}>
                  {data.dailySeries.map((day) => {
                    const expectedH = Math.round((day.optedIn / maxChartVal) * 180);
                    const servedH = Math.round((day.served / maxChartVal) * 180);
                    const isSelected = hoveredDay?.date === day.date;

                    return (
                      <button
                        key={day.date}
                        type="button"
                        onMouseEnter={() => setHoveredDay(day)}
                        onClick={() => setHoveredDay(day)}
                        className={`focus-ring group flex h-full flex-col items-center justify-end rounded-[8px] px-1 pt-2 transition-ui ${
                          isSelected ? "bg-[#f7f4ee]" : "hover:bg-[#f7f4ee]/60"
                        }`}
                      >
                        <div className="flex items-end gap-1.5">
                          <div
                            style={{ height: Math.max(8, expectedH) }}
                            className="w-4 rounded-t-[4px] bg-[#dfd6c7] transition-ui sm:w-5"
                          />
                          <div
                            style={{ height: Math.max(8, servedH) }}
                            className="w-4 rounded-t-[4px] bg-[#b84a27] transition-ui sm:w-5"
                          />
                        </div>
                        <span className="mt-2.5 font-mono text-[11px] text-[#7b7266]">
                          {day.date.slice(5)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Day Readout */}
                {hoveredDay && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-4 text-[13px]">
                    <span className="font-medium text-[#1f1b16]">
                      {formatDisplayDate(hoveredDay.date)}
                    </span>
                    <div className="flex flex-wrap gap-5 font-mono text-[12px] tabular-nums text-[#5e554a]">
                      <span>Opted in: {hoveredDay.optedIn}</span>
                      <span className="text-[#b84a27]">Served: {hoveredDay.served}</span>
                      <span>Skipped: {hoveredDay.skipped}</span>
                      <span>Wastage: {hoveredDay.wastageKg} kg</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Feedback Stream */}
            <div
              id="feedback-stream"
              className="shadow-card flex flex-col rounded-[12px] border bg-[#fdfbf7] lg:col-span-4"
            >
              <div className="border-b px-5 py-4">
                <h2 className="text-[16px] font-medium text-[#1f1b16]">
                  Student feedback
                </h2>
                <p className="mt-0.5 text-[12px] text-[#7b7266]">
                  Latest verified meal notes
                </p>
              </div>
              <div className="divide-y">
                {data.feedbacks.length === 0 ? (
                  <div className="p-5 text-[13px] text-[#7b7266]">
                    No meal feedback submitted yet.
                  </div>
                ) : (
                  data.feedbacks.slice(0, 4).map((f) => (
                    <div key={f.id} className="p-4">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[#1f1b16]">
                          {f.student.name}
                        </span>
                        <span className="font-mono tabular-nums text-[#b84a27]">
                          {f.rating}/5
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[#7b7266]">
                        {MEAL_LABELS[f.menuSlot.mealType]} · {f.menuSlot.serviceDate}
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[#5e554a]">
                        {f.comment}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </RevealSection>

          {/* Menu Publisher + Schedule Table */}
          <RevealSection id="menu-manager" className="mt-8 grid gap-6 lg:grid-cols-12">
            {/* Publish / Update Menu Slot */}
            <div className="shadow-card h-fit rounded-[12px] border bg-[#fdfbf7] p-6 lg:col-span-5">
              <h2 className="text-[16px] font-medium text-[#1f1b16]">
                Publish or update menu slot
              </h2>
              <p className="mt-0.5 text-[12px] text-[#7b7266]">
                Publishing a slot automatically provisions passes for all registered students.
              </p>

              <form onSubmit={handlePublishMenu} className="mt-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e554a]">
                      Service date
                    </label>
                    <input
                      type="date"
                      required
                      value={serviceDate}
                      onChange={(e) => setServiceDate(e.target.value)}
                      className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-2.5 font-mono text-[13px] text-[#1f1b16]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e554a]">
                      Meal type
                    </label>
                    <select
                      value={mealType}
                      onChange={(e) =>
                        setMealType(
                          e.target.value as
                            | "BREAKFAST"
                            | "LUNCH"
                            | "SNACKS"
                            | "DINNER"
                        )
                      }
                      className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-2.5 text-[13px] text-[#1f1b16]"
                    >
                      <option value="BREAKFAST">Breakfast</option>
                      <option value="LUNCH">Lunch</option>
                      <option value="SNACKS">Snacks</option>
                      <option value="DINNER">Dinner</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#5e554a]">
                    Menu title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Dal Makhani & Jeera Rice"
                    className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[13px] text-[#1f1b16] placeholder:text-[#7b7266]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#5e554a]">
                    Dishes (comma-separated)
                  </label>
                  <input
                    type="text"
                    required
                    value={itemsText}
                    onChange={(e) => setItemsText(e.target.value)}
                    placeholder="Dal Makhani, Jeera Rice, Butter Roti, Boondi Raita"
                    className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[13px] text-[#1f1b16] placeholder:text-[#7b7266]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e554a]">
                      Window
                    </label>
                    <input
                      type="text"
                      required
                      value={servingWindow}
                      onChange={(e) => setServingWindow(e.target.value)}
                      className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-2.5 font-mono text-[12px] text-[#1f1b16]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e554a]">
                      Rebate (₹)
                    </label>
                    <input
                      type="number"
                      required
                      value={rebateValue}
                      onChange={(e) => setRebateValue(e.target.value)}
                      className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-2.5 font-mono text-[13px] text-[#1f1b16]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e554a]">
                      Calories
                    </label>
                    <input
                      type="number"
                      required
                      value={calories}
                      onChange={(e) => setCalories(e.target.value)}
                      className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-2.5 font-mono text-[13px] text-[#1f1b16]"
                    />
                  </div>
                </div>

                {saveNotice && (
                  <div className="rounded-[8px] bg-[#16a34a]/10 px-3 py-2 text-[12px] text-[#15803d]">
                    {saveNotice}
                  </div>
                )}

                <button
                  type="submit"
                  className="focus-ring transition-ui h-9 w-full rounded-[8px] bg-[#b84a27] px-4 text-[13px] font-medium text-[#fdfbf7] hover:bg-[#9e3d1e] active:scale-[0.98]"
                >
                  Publish menu slot
                </button>
              </form>
            </div>

            {/* Schedule Table */}
            <div className="shadow-card overflow-hidden rounded-[12px] border bg-[#fdfbf7] lg:col-span-7">
              <div className="border-b px-5 py-4">
                <h2 className="text-[16px] font-medium text-[#1f1b16]">
                  Published meal schedule
                </h2>
                <p className="mt-0.5 text-[12px] text-[#7b7266]">
                  Live headcount commitments across upcoming and recent services
                </p>
              </div>
              <div className="max-h-[460px] overflow-y-auto divide-y">
                {data.slots
                  .filter((s) => s.serviceDate >= data.today)
                  .slice(0, 16)
                  .map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between gap-4 px-5 py-3 text-[13px]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[12px] text-[#7b7266]">
                            {formatDisplayDate(slot.serviceDate)}
                          </span>
                          <span className="font-medium text-[#1f1b16]">
                            {MEAL_LABELS[slot.mealType]}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[#5e554a]">
                          {slot.title}
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono text-[12px] tabular-nums">
                        <div className="text-[#1f1b16]">
                          {slot.optedInCount} opted · {slot.servedCount} served
                        </div>
                        <div className="text-[#7b7266]">
                          {slot.skippedCount} skipped · ₹{slot.rebateValue}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </RevealSection>

          {/* Approved Student Eligibility */}
          <RevealSection id="student-eligibility" className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="shadow-card h-fit rounded-[12px] border bg-[#fdfbf7] p-6 lg:col-span-5">
              <h2 className="text-[16px] font-medium text-[#1f1b16]">
                Approve student for registration
              </h2>
              <p className="mt-0.5 text-[12px] text-[#7b7266]">
                Only roll numbers and college emails on this list can self-register as students.
              </p>

              <form onSubmit={handleApproveStudent} className="mt-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e554a]">
                      Roll number
                    </label>
                    <input
                      type="text"
                      required
                      value={appRoll}
                      onChange={(e) => setAppRoll(e.target.value)}
                      placeholder="12410042"
                      className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-3 font-mono text-[13px] text-[#1f1b16]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e554a]">
                      Hostel block
                    </label>
                    <input
                      type="text"
                      value={appBlock}
                      onChange={(e) => setAppBlock(e.target.value)}
                      className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[13px] text-[#1f1b16]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#5e554a]">
                    College email
                  </label>
                  <input
                    type="email"
                    required
                    value={appEmail}
                    onChange={(e) => setAppEmail(e.target.value)}
                    placeholder="student@college.edu"
                    className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[13px] text-[#1f1b16]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#5e554a]">
                    Student name (optional)
                  </label>
                  <input
                    type="text"
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    placeholder="Full name"
                    className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[13px] text-[#1f1b16]"
                  />
                </div>

                {appError && (
                  <div className="rounded-[8px] border border-[#dc2626]/20 bg-[#dc2626]/8 px-3 py-2 text-[12px] text-[#dc2626]">
                    {appError}
                  </div>
                )}

                {appNotice && (
                  <div className="rounded-[8px] bg-[#16a34a]/10 px-3 py-2 text-[12px] text-[#15803d]">
                    {appNotice}
                  </div>
                )}

                <button
                  type="submit"
                  className="focus-ring transition-ui h-9 w-full rounded-[8px] bg-[#1f1b16] px-4 text-[13px] font-medium text-[#fdfbf7] hover:bg-[#332c24] active:scale-[0.98]"
                >
                  Add to approved list
                </button>
              </form>
            </div>

            <div className="shadow-card overflow-hidden rounded-[12px] border bg-[#fdfbf7] lg:col-span-7">
              <div className="border-b px-5 py-4">
                <h2 className="text-[16px] font-medium text-[#1f1b16]">
                  Approved student eligibility list
                </h2>
                <p className="mt-0.5 text-[12px] text-[#7b7266]">
                  Pre-approved roll numbers and registration status
                </p>
              </div>
              <div className="max-h-[340px] overflow-y-auto divide-y">
                {approvedStudents.length === 0 ? (
                  <div className="p-5 text-[13px] text-[#7b7266]">
                    No pre-approved roll numbers added yet.
                  </div>
                ) : (
                  approvedStudents.map((st) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between gap-4 px-5 py-3 text-[13px]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-medium text-[#1f1b16]">
                            {st.rollNumber}
                          </span>
                          {st.fullName && (
                            <span className="truncate text-[#5e554a]">
                              · {st.fullName}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-[#7b7266]">
                          {st.email}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-[6px] px-2.5 py-0.5 font-mono text-[11px] ${
                          st.registered
                            ? "bg-[#16a34a]/10 text-[#15803d]"
                            : "bg-[#efe9df] text-[#7b7266]"
                        }`}
                      >
                        {st.registered ? "Registered" : "Pending"}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </RevealSection>
        </>
      )}
    </AppShell>
  );
}
