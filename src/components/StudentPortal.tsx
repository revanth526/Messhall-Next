"use client";

import React, { useEffect, useState, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Clock,
  SkipForward,
  Star,
  Utensils,
} from "lucide-react";
import { AppShell, NavItem } from "./AppShell";
import { RevealSection } from "./RevealSection";
import { formatCurrencyINR, formatDisplayDate, MEAL_LABELS } from "@/lib/dates";
import { safeFetchJson } from "@/lib/http";

interface Participation {
  id: string;
  status: "OPTED_IN" | "SKIPPED" | "SERVED";
  passCode: string;
  servedAt: string | null;
}

interface Feedback {
  id: string;
  rating: number;
  comment: string;
  wastageLevel: "LOW" | "MODERATE" | "HIGH";
}

interface MenuSlotItem {
  id: string;
  serviceDate: string;
  mealType: "BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER";
  title: string;
  items: string[];
  servingWindow: string;
  rebateValue: number;
  calories: number;
  participation: Participation | null;
  feedback: Feedback | null;
}

interface LedgerEntry {
  id: string;
  month: string;
  type: "MONTHLY_FEE" | "REBATE_CREDIT" | "EXTRA_ITEM" | "ADJUSTMENT";
  description: string;
  amount: number;
  createdAt: string;
}

interface OverviewData {
  user: {
    id: string;
    name: string;
    email: string;
    role: "STUDENT" | "STAFF" | "ADMIN";
    rollNumber: string | null;
    hostelBlock: string | null;
    roomNumber: string | null;
    dietaryPref: "VEG" | "NON_VEG" | "JAIN";
    monthlyBaseFee: number;
  };
  today: string;
  currentMonth: string;
  slots: MenuSlotItem[];
  ledger: {
    month: string;
    netPayable: number;
    totalRebates: number;
    entries: LedgerEntry[];
  };
}

const STUDENT_NAV: NavItem[] = [
  { label: "Meal schedule", href: "/student", icon: "menu" },
  { label: "Meal pass", href: "/student#pass", icon: "pass" },
  { label: "Monthly ledger", href: "/student#ledger", icon: "ledger" },
  { label: "Meal feedback", href: "/student#feedback", icon: "feedback" },
];

export function StudentPortal({
  initialUser,
}: {
  initialUser: OverviewData["user"];
}) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busySlotId, setBusySlotId] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>("ALL");
  const [feedbackSlotId, setFeedbackSlotId] = useState<string>("");
  const [rating, setRating] = useState<number>(5);
  const [wastageLevel, setWastageLevel] = useState<"LOW" | "MODERATE" | "HIGH">("LOW");
  const [comment, setComment] = useState<string>("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    const result = await safeFetchJson<OverviewData>("/api/student/overview");
    if (!result.ok || !result.data) {
      setErrorMsg(result.error || "Unable to load student dining schedule");
      setLoading(false);
      return;
    }

    const json = result.data;
    setData(json);
    setSelectedDay((prev) => (prev === "ALL" ? json.today : prev));

    const pastOrServed = json.slots.filter((s) => s.serviceDate <= json.today);
    if (pastOrServed.length > 0) {
      setFeedbackSlotId((prev) => prev || pastOrServed[pastOrServed.length - 1].id);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleToggleMeal(slotId: string, action: "OPT_IN" | "SKIP") {
    setBusySlotId(slotId);
    setErrorMsg(null);
    const result = await safeFetchJson<{ participation?: Participation }>(
      "/api/student/participation",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ menuSlotId: slotId, action }),
      }
    );

    if (!result.ok) {
      setErrorMsg(result.error || "Could not update meal status");
    } else {
      await loadOverview();
    }
    setBusySlotId(null);
  }

  async function handleFeedbackSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!feedbackSlotId || submittingFeedback) return;

    const trimmedComment = comment.trim();
    if (trimmedComment.length < 3) {
      setFeedbackError("Please enter a note of at least 3 characters.");
      return;
    }

    setSubmittingFeedback(true);
    setFeedbackNotice(null);
    setFeedbackError(null);
    setErrorMsg(null);

    const result = await safeFetchJson<{ feedback?: Feedback }>(
      "/api/student/feedback",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuSlotId: feedbackSlotId,
          rating,
          comment: trimmedComment,
          wastageLevel,
        }),
      }
    );

    if (!result.ok) {
      setFeedbackError(result.error || "Could not save feedback");
      setSubmittingFeedback(false);
      return;
    }

    setComment("");
    setFeedbackNotice("Feedback recorded for kitchen review");
    setSubmittingFeedback(false);
    await loadOverview();
  }

  const slots = data?.slots ?? [];
  const today = data?.today ?? "";
  const uniqueDates = Array.from(new Set(slots.map((s) => s.serviceDate)));

  // Active pass = next OPTED_IN meal today or upcoming
  const activePassSlot =
    slots.find(
      (s) =>
        s.serviceDate >= today &&
        s.participation?.status === "OPTED_IN"
    ) ??
    slots.find((s) => s.serviceDate === today) ??
    slots[0];

  const filteredSlots =
    selectedDay === "ALL"
      ? slots
      : slots.filter((s) => s.serviceDate === selectedDay);

  const pastOrTodaySlots = slots.filter((s) => s.serviceDate <= today);

  return (
    <AppShell
      user={initialUser}
      sectionLabel="Student dining"
      navItems={STUDENT_NAV}
    >
      {/* Page Title */}
      <div className="flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[12px] text-[#7b7266]">
            {initialUser.rollNumber || "STUDENT"} · {initialUser.hostelBlock || "Hostel"}
            {initialUser.roomNumber ? ` · Room ${initialUser.roomNumber}` : ""}
          </div>
          <h1 className="mt-1 font-serif text-[32px] leading-[1.15] font-normal text-[#1f1b16]">
            Dining schedule &amp; pass
          </h1>
        </div>
        <div className="flex items-center gap-3 text-[13px] text-[#5e554a]">
          <span className="rounded-[6px] border bg-[#fdfbf7] px-3 py-1.5 font-mono text-[12px]">
            Preference: {initialUser.dietaryPref.replace("_", "-")}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-4 rounded-[8px] border border-[#dc2626]/20 bg-[#dc2626]/8 px-4 py-2.5 text-[13px] text-[#dc2626]">
          {errorMsg}
        </div>
      )}

      {loading || !data ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="h-64 rounded-[12px] border bg-[#fdfbf7] p-6 lg:col-span-7" />
          <div className="h-64 rounded-[12px] border bg-[#fdfbf7] p-6 lg:col-span-5" />
        </div>
      ) : (
        <>
          {/* Top Moment: Active Meal Pass + Monthly Rebate Summary */}
          <RevealSection id="pass" className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Digital Meal Pass Ticket */}
            <div className="shadow-card card-lift flex flex-col justify-between rounded-[16px] border bg-[#fdfbf7] p-6 lg:col-span-7">
              {activePassSlot && activePassSlot.participation ? (
                <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-mono text-[12px] text-[#7b7266]">
                      <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
                      <span>
                        {activePassSlot.serviceDate === today
                          ? "Today's active pass"
                          : `Next pass · ${formatDisplayDate(activePassSlot.serviceDate)}`}
                      </span>
                    </div>

                    <h2 className="mt-2 text-[22px] font-medium text-[#1f1b16]">
                      {MEAL_LABELS[activePassSlot.mealType]} — {activePassSlot.title}
                    </h2>

                    <div className="mt-2 flex flex-wrap items-center gap-4 text-[13px] text-[#5e554a]">
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Clock className="h-3.5 w-3.5 text-[#7b7266]" strokeWidth={1.5} />
                        {activePassSlot.servingWindow}
                      </span>
                      <span className="font-mono text-[#1f1b16]">
                        {activePassSlot.participation.passCode}
                      </span>
                    </div>

                    <div className="ticket-divider mt-5 pt-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {activePassSlot.items.map((item) => (
                          <span
                            key={item}
                            className="rounded-[6px] border bg-[#f7f4ee] px-2.5 py-1 text-[12px] text-[#5e554a]"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Crisp QR Code */}
                  <div className="flex shrink-0 flex-col items-center rounded-[12px] border bg-[#f7f4ee] p-3.5">
                    <QRCodeSVG
                      value={activePassSlot.participation.passCode}
                      size={112}
                      bgColor="#f7f4ee"
                      fgColor="#1f1b16"
                      level="M"
                    />
                    <span className="mt-2 font-mono text-[11px] text-[#5e554a]">
                      {activePassSlot.participation.passCode}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-[14px] text-[#7b7266]">
                  No upcoming active pass found. Opt in to a meal below to generate a pass.
                </div>
              )}
            </div>

            {/* Monthly Fee & Rebate Summary */}
            <div className="shadow-card card-lift flex flex-col justify-between rounded-[16px] border bg-[#fdfbf7] p-6 lg:col-span-5">
              <div>
                <div className="font-mono text-[12px] text-[#7b7266]">
                  Billing cycle · {data.ledger.month}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="rounded-[10px] border bg-[#f7f4ee] p-4">
                    <div className="text-[12px] text-[#7b7266]">Net payable</div>
                    <div className="mt-1.5 font-mono text-[28px] leading-none font-medium tabular-nums text-[#1f1b16]">
                      {formatCurrencyINR(data.ledger.netPayable)}
                    </div>
                  </div>
                  <div className="rounded-[10px] border bg-[#f7f4ee] p-4">
                    <div className="text-[12px] text-[#7b7266]">Rebates credited</div>
                    <div className="mt-1.5 font-mono text-[28px] leading-none font-medium tabular-nums text-[#15803d]">
                      {formatCurrencyINR(data.ledger.totalRebates)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t pt-4 text-[13px] text-[#5e554a]">
                <span>Base subscription</span>
                <span className="font-mono tabular-nums text-[#1f1b16]">
                  {formatCurrencyINR(data.user.monthlyBaseFee)}
                </span>
              </div>
            </div>
          </RevealSection>

          {/* Menu Schedule & Opt-in / Skip Controls */}
          <RevealSection className="mt-10">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-[18px] font-medium text-[#1f1b16]">
                  Menu &amp; meal attendance
                </h2>
                <p className="mt-0.5 text-[13px] text-[#7b7266]">
                  Skip upcoming meals to receive an instant rebate credit on your monthly ledger.
                </p>
              </div>

              {/* Date Filter Ribbon */}
              <div className="flex flex-wrap gap-1.5">
                {uniqueDates.slice(0, 7).map((dateKey) => {
                  const isToday = dateKey === today;
                  const active = selectedDay === dateKey;
                  return (
                    <button
                      key={dateKey}
                      type="button"
                      onClick={() => setSelectedDay(dateKey)}
                      className={`focus-ring transition-ui h-8 rounded-[8px] px-3 text-[13px] ${
                        active
                          ? "bg-[#1f1b16] font-medium text-[#fdfbf7]"
                          : "border bg-[#fdfbf7] text-[#5e554a] hover:bg-[#efe9df]"
                      }`}
                    >
                      {isToday ? "Today" : formatDisplayDate(dateKey)}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setSelectedDay("ALL")}
                  className={`focus-ring transition-ui h-8 rounded-[8px] px-3 text-[13px] ${
                    selectedDay === "ALL"
                      ? "bg-[#1f1b16] font-medium text-[#fdfbf7]"
                      : "border bg-[#fdfbf7] text-[#5e554a] hover:bg-[#efe9df]"
                  }`}
                >
                  All days
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {filteredSlots.map((slot) => {
                const status = slot.participation?.status ?? "OPTED_IN";
                const isPast = slot.serviceDate < today;
                const isServed = status === "SERVED";
                const isSkipped = status === "SKIPPED";
                const busy = busySlotId === slot.id;

                return (
                  <div
                    key={slot.id}
                    className="shadow-card card-lift flex flex-col justify-between rounded-[12px] border bg-[#fdfbf7] p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[15px] font-medium text-[#1f1b16]">
                              {MEAL_LABELS[slot.mealType]}
                            </span>
                            <span className="font-mono text-[12px] text-[#7b7266]">
                              {formatDisplayDate(slot.serviceDate)} · {slot.servingWindow}
                            </span>
                          </div>
                          <div className="mt-1 text-[14px] text-[#5e554a]">
                            {slot.title}
                          </div>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-[6px] px-2.5 py-1 font-mono text-[11px] ${
                            isServed
                              ? "bg-[#16a34a]/10 text-[#15803d]"
                              : isSkipped
                              ? "bg-[#efe9df] text-[#7b7266]"
                              : "bg-[#b84a27]/10 text-[#b84a27]"
                          }`}
                        >
                          {isServed ? "Served" : isSkipped ? "Skipped" : "Opted in"}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {slot.items.map((dish) => (
                          <span
                            key={dish}
                            className="rounded-[6px] border bg-[#f7f4ee] px-2 py-0.5 text-[12px] text-[#5e554a]"
                          >
                            {dish}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t pt-3.5">
                      <div className="font-mono text-[12px] tabular-nums text-[#7b7266]">
                        {slot.calories} kcal · ₹{slot.rebateValue} rebate
                      </div>

                      {!isPast && !isServed ? (
                        isSkipped ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleMeal(slot.id, "OPT_IN")}
                            className="focus-ring transition-ui inline-flex h-8 items-center gap-1.5 rounded-[8px] border bg-[#efe9df] px-3 text-[13px] font-medium text-[#1f1b16] hover:bg-[#ebe3d6] disabled:opacity-50"
                          >
                            <Utensils className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>{busy ? "Updating" : "Re-join meal"}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleMeal(slot.id, "SKIP")}
                            className="focus-ring transition-ui inline-flex h-8 items-center gap-1.5 rounded-[8px] border bg-[#fdfbf7] px-3 text-[13px] font-medium text-[#5e554a] hover:border-[#b84a27]/40 hover:text-[#b84a27] disabled:opacity-50"
                          >
                            <SkipForward className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>{busy ? "Updating" : `Skip for ₹${slot.rebateValue}`}</span>
                          </button>
                        )
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[12px] text-[#7b7266]">
                          <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>{slot.participation?.passCode ?? "Closed"}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </RevealSection>

          {/* Bottom Split: Ledger Table (7 cols) + Meal Feedback Form (5 cols) */}
          <RevealSection className="mt-10 grid gap-6 lg:grid-cols-12">
            {/* Monthly Ledger */}
            <div
              id="ledger"
              className="shadow-card overflow-hidden rounded-[12px] border bg-[#fdfbf7] lg:col-span-7"
            >
              <div className="flex items-center justify-between border-b px-5 py-4">
                <div>
                  <h2 className="text-[16px] font-medium text-[#1f1b16]">
                    Monthly fee &amp; rebate ledger
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#7b7266]">
                    Real-time itemized charges and meal opt-out credits for {data.ledger.month}
                  </p>
                </div>
                <span className="font-mono text-[13px] font-medium tabular-nums text-[#1f1b16]">
                  Net {formatCurrencyINR(data.ledger.netPayable)}
                </span>
              </div>

              <div className="divide-y">
                {data.ledger.entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-4 px-5 py-3 text-[13px]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[#1f1b16]">
                        {entry.description}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[#7b7266]">
                        {entry.type.replace("_", " ").toLowerCase()}
                      </div>
                    </div>
                    <div
                      className={`shrink-0 font-mono text-[13px] font-medium tabular-nums ${
                        entry.amount < 0 ? "text-[#15803d]" : "text-[#1f1b16]"
                      }`}
                    >
                      {formatCurrencyINR(entry.amount)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Meal Feedback */}
            <div
              id="feedback"
              className="shadow-card rounded-[12px] border bg-[#fdfbf7] p-5 lg:col-span-5"
            >
              <h2 className="text-[16px] font-medium text-[#1f1b16]">
                Log meal feedback
              </h2>
              <p className="mt-0.5 text-[12px] text-[#7b7266]">
                Your notes go directly to the kitchen supervisor and dining office.
              </p>

              <form onSubmit={handleFeedbackSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#5e554a]">
                    Meal slot
                  </label>
                  <select
                    value={feedbackSlotId}
                    onChange={(e) => setFeedbackSlotId(e.target.value)}
                    className="focus-ring transition-ui mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[13px] text-[#1f1b16] hover:border-[#1f1b16]/25"
                  >
                    {pastOrTodaySlots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {formatDisplayDate(s.serviceDate)} · {MEAL_LABELS[s.mealType]} — {s.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e554a]">
                      Rating
                    </label>
                    <div className="mt-1 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="focus-ring rounded-[6px] p-1"
                          aria-label={`Rate ${star} out of 5`}
                        >
                          <Star
                            className={`h-4 w-4 ${
                              star <= rating
                                ? "fill-[#b84a27] text-[#b84a27]"
                                : "text-[#7b7266]"
                            }`}
                            strokeWidth={1.5}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-medium text-[#5e554a]">
                      Plate wastage
                    </label>
                    <select
                      value={wastageLevel}
                      onChange={(e) =>
                        setWastageLevel(
                          e.target.value as "LOW" | "MODERATE" | "HIGH"
                        )
                      }
                      className="focus-ring transition-ui mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-2.5 text-[13px] text-[#1f1b16] hover:border-[#1f1b16]/25"
                    >
                      <option value="LOW">Low</option>
                      <option value="MODERATE">Moderate</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#5e554a]">
                    Notes
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Comment on taste, temperature, or portion balance"
                    className="focus-ring transition-ui mt-1 w-full rounded-[8px] border bg-[#f7f4ee] p-3 text-[13px] text-[#1f1b16] placeholder:text-[#7b7266] hover:border-[#1f1b16]/25"
                  />
                </div>

                {feedbackError && (
                  <div className="rounded-[8px] border border-[#dc2626]/20 bg-[#dc2626]/8 px-3 py-2 text-[12px] text-[#dc2626]">
                    {feedbackError}
                  </div>
                )}

                {feedbackNotice && (
                  <div className="rounded-[8px] bg-[#16a34a]/10 px-3 py-2 text-[12px] text-[#15803d]">
                    {feedbackNotice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingFeedback || pastOrTodaySlots.length === 0}
                  className="focus-ring transition-ui h-9 w-full rounded-[8px] bg-[#1f1b16] px-4 text-[13px] font-medium text-[#fdfbf7] hover:bg-[#332c24] active:scale-[0.98] disabled:opacity-50"
                >
                  {submittingFeedback ? "Submitting" : "Submit feedback"}
                </button>
              </form>
            </div>
          </RevealSection>
        </>
      )}
    </AppShell>
  );
}
