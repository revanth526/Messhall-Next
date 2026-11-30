"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Search, ChefHat } from "lucide-react";
import { AppShell, NavItem } from "./AppShell";
import { RevealSection } from "./RevealSection";
import { formatDisplayDate, MEAL_LABELS } from "@/lib/dates";
import { safeFetchJson } from "@/lib/http";

interface StaffParticipation {
  id: string;
  passCode: string;
  status: "OPTED_IN" | "SKIPPED" | "SERVED";
  servedAt: string | null;
  student: {
    id: string;
    name: string;
    rollNumber: string | null;
    hostelBlock: string | null;
    dietaryPref: "VEG" | "NON_VEG" | "JAIN";
  };
}

interface StaffSlot {
  id: string;
  serviceDate: string;
  mealType: "BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER";
  title: string;
  items: string[];
  servingWindow: string;
  counts: {
    expected: number;
    served: number;
    skipped: number;
    remaining: number;
  };
  prepLog: {
    id: string;
    prepared: number;
    wastageKg: number;
    notes: string | null;
  } | null;
  participations: StaffParticipation[];
}

const STAFF_NAV: NavItem[] = [
  { label: "Counter check-in", href: "/staff", icon: "checkin" },
  { label: "Batch & wastage log", href: "/staff#prep-log", icon: "prep" },
];

export function StaffPortal({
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
  const [serviceDate, setServiceDate] = useState<string>("");
  const [slots, setSlots] = useState<StaffSlot[]>([]);
  const [activeSlotId, setActiveSlotId] = useState<string>("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Prep log state
  const [prepared, setPrepared] = useState<string>("0");
  const [wastageKg, setWastageKg] = useState<string>("0");
  const [notes, setNotes] = useState<string>("");
  const [prepSaved, setPrepSaved] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const result = await safeFetchJson<{ serviceDate: string; slots: StaffSlot[] }>(
      "/api/staff/checkin"
    );
    if (!result.ok || !result.data) {
      setBanner({ type: "error", text: result.error || "Unable to load counter schedule" });
      setLoading(false);
      return;
    }

    const json = result.data;
    setServiceDate(json.serviceDate);
    setSlots(json.slots);

    if (json.slots.length > 0) {
      const chosen =
        json.slots.find((s) => s.id === activeSlotId) ??
        json.slots.find((s) => s.mealType === "LUNCH") ??
        json.slots[0];
      setActiveSlotId(chosen.id);
      setPrepared(String(chosen.prepLog?.prepared ?? chosen.counts.expected));
      setWastageKg(String(chosen.prepLog?.wastageKg ?? 0));
      setNotes(chosen.prepLog?.notes ?? "");
    }
    setLoading(false);
  }, [activeSlotId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeSlot = slots.find((s) => s.id === activeSlotId) ?? slots[0];

  function handleSelectSlot(slot: StaffSlot) {
    setActiveSlotId(slot.id);
    setPrepared(String(slot.prepLog?.prepared ?? slot.counts.expected));
    setWastageKg(String(slot.prepLog?.wastageKg ?? 0));
    setNotes(slot.prepLog?.notes ?? "");
    setBanner(null);
    setPrepSaved(null);
  }

  async function verifyPass(inputQuery: string) {
    if (!activeSlot || !inputQuery.trim()) return;
    setSubmitting(true);
    setBanner(null);
    const result = await safeFetchJson<{
      participation: {
        student: { name: string; rollNumber: string | null; dietaryPref: string };
      };
    }>("/api/staff/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        menuSlotId: activeSlot.id,
        query: inputQuery.trim(),
      }),
    });

    if (!result.ok || !result.data) {
      setBanner({ type: "error", text: result.error || "Verification failed" });
    } else {
      setBanner({
        type: "success",
        text: `Checked in ${result.data.participation.student.name} (${result.data.participation.student.rollNumber}) · ${result.data.participation.student.dietaryPref}`,
      });
      setQuery("");
      await loadData();
    }
    setSubmitting(false);
  }

  async function handlePrepSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSlot) return;
    setPrepSaved(null);

    const result = await safeFetchJson("/api/staff/prep-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        menuSlotId: activeSlot.id,
        prepared: Number(prepared) || 0,
        wastageKg: Number(wastageKg) || 0,
        notes,
      }),
    });

    if (result.ok) {
      setPrepSaved("Kitchen prep and wastage log saved");
      await loadData();
    } else {
      setBanner({ type: "error", text: result.error || "Unable to save prep log" });
    }
  }

  return (
    <AppShell
      user={initialUser}
      sectionLabel="Kitchen operations"
      navItems={STAFF_NAV}
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[12px] text-[#7b7266]">
            {serviceDate ? formatDisplayDate(serviceDate) : "Today"} · Counter A
          </div>
          <h1 className="mt-1 font-serif text-[32px] leading-[1.15] font-normal text-[#1f1b16]">
            Counter check-in &amp; prep log
          </h1>
        </div>

        {/* Meal Slot Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {slots.map((slot) => {
            const active = slot.id === activeSlot?.id;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => handleSelectSlot(slot)}
                className={`focus-ring transition-ui h-9 rounded-[8px] px-3.5 text-[13px] ${
                  active
                    ? "bg-[#1f1b16] font-medium text-[#fdfbf7]"
                    : "border bg-[#fdfbf7] text-[#5e554a] hover:bg-[#efe9df]"
                }`}
              >
                {MEAL_LABELS[slot.mealType]}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="mt-8 h-64 rounded-[12px] border bg-[#fdfbf7]" />
      ) : !activeSlot ? (
        <div className="mt-8 rounded-[12px] border bg-[#fdfbf7] p-8 text-[14px] text-[#7b7266]">
          No meal slots scheduled for today yet.
        </div>
      ) : (
        <>
          {/* 4 Compact Stat Cards */}
          <RevealSection className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="shadow-card card-lift rounded-[12px] border bg-[#fdfbf7] p-5">
              <div className="text-[12px] text-[#7b7266]">Expected headcount</div>
              <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-[#1f1b16]">
                {activeSlot.counts.expected}
              </div>
            </div>
            <div className="shadow-card card-lift rounded-[12px] border bg-[#fdfbf7] p-5">
              <div className="text-[12px] text-[#7b7266]">Served so far</div>
              <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-[#15803d]">
                {activeSlot.counts.served}
              </div>
            </div>
            <div className="shadow-card card-lift rounded-[12px] border bg-[#fdfbf7] p-5">
              <div className="text-[12px] text-[#7b7266]">Remaining in queue</div>
              <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-[#b84a27]">
                {activeSlot.counts.remaining}
              </div>
            </div>
            <div className="shadow-card card-lift rounded-[12px] border bg-[#fdfbf7] p-5">
              <div className="text-[12px] text-[#7b7266]">Skipped for rebate</div>
              <div className="mt-2 font-mono text-[28px] leading-none font-medium tabular-nums text-[#5e554a]">
                {activeSlot.counts.skipped}
              </div>
            </div>
          </RevealSection>

          {/* Check-in Terminal + Prep Log */}
          <RevealSection className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Pass / Roll Verification */}
            <div className="shadow-card rounded-[12px] border bg-[#fdfbf7] p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-medium text-[#1f1b16]">
                    Verify student meal pass
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#7b7266]">
                    {MEAL_LABELS[activeSlot.mealType]} · {activeSlot.servingWindow} — {activeSlot.title}
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  verifyPass(query);
                }}
                className="mt-4 flex gap-2.5"
              >
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#7b7266]"
                    strokeWidth={1.5}
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Enter pass code or roll number (e.g. 24CS041)"
                    className="focus-ring h-10 w-full rounded-[8px] border bg-[#f7f4ee] pr-3 pl-9 font-mono text-[13px] text-[#1f1b16] placeholder:font-sans placeholder:text-[#7b7266]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || !query.trim()}
                  className="focus-ring transition-ui h-10 shrink-0 rounded-[8px] bg-[#b84a27] px-5 text-[14px] font-medium text-[#fdfbf7] hover:bg-[#9e3d1e] active:scale-[0.98] disabled:opacity-50"
                >
                  {submitting ? "Checking" : "Verify pass"}
                </button>
              </form>

              {banner && (
                <div
                  className={`mt-4 flex items-center gap-2.5 rounded-[8px] border px-3.5 py-2.5 text-[13px] ${
                    banner.type === "success"
                      ? "border-[#16a34a]/20 bg-[#16a34a]/8 text-[#15803d]"
                      : "border-[#dc2626]/20 bg-[#dc2626]/8 text-[#dc2626]"
                  }`}
                >
                  {banner.type === "success" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  )}
                  <span>{banner.text}</span>
                </div>
              )}

              {/* Student Roster Table */}
              <div className="mt-6 overflow-hidden rounded-[10px] border">
                <div className="grid grid-cols-12 border-b bg-[#efe9df]/60 px-4 py-2.5 text-[12px] font-medium text-[#5e554a]">
                  <div className="col-span-3">Roll / Pass</div>
                  <div className="col-span-4">Student</div>
                  <div className="col-span-2">Status</div>
                  <div className="col-span-3 text-right">Action</div>
                </div>
                <div className="divide-y">
                  {activeSlot.participations.map((p) => (
                    <div
                      key={p.id}
                      className="grid grid-cols-12 items-center px-4 py-3 text-[13px]"
                    >
                      <div className="col-span-3 font-mono text-[12px] text-[#1f1b16]">
                        <div>{p.student.rollNumber || "—"}</div>
                        <div className="text-[11px] text-[#7b7266]">{p.passCode}</div>
                      </div>
                      <div className="col-span-4 min-w-0 pr-2">
                        <div className="truncate font-medium text-[#1f1b16]">
                          {p.student.name}
                        </div>
                        <div className="text-[11px] text-[#7b7266]">
                          {p.student.dietaryPref.replace("_", "-")} · {p.student.hostelBlock}
                        </div>
                      </div>
                      <div className="col-span-2">
                        <span
                          className={`inline-flex rounded-[6px] px-2 py-0.5 font-mono text-[11px] ${
                            p.status === "SERVED"
                              ? "bg-[#16a34a]/10 text-[#15803d]"
                              : p.status === "SKIPPED"
                              ? "bg-[#efe9df] text-[#7b7266]"
                              : "bg-[#b84a27]/10 text-[#b84a27]"
                          }`}
                        >
                          {p.status === "SERVED"
                            ? "Served"
                            : p.status === "SKIPPED"
                            ? "Skipped"
                            : "Waiting"}
                        </span>
                      </div>
                      <div className="col-span-3 text-right">
                        {p.status === "OPTED_IN" ? (
                          <button
                            type="button"
                            onClick={() => verifyPass(p.passCode)}
                            disabled={submitting}
                            className="focus-ring transition-ui h-7 rounded-[6px] border bg-[#f7f4ee] px-2.5 text-[12px] font-medium text-[#1f1b16] hover:bg-[#efe9df]"
                          >
                            Check in
                          </button>
                        ) : (
                          <span className="font-mono text-[11px] text-[#7b7266]">
                            {p.servedAt
                              ? new Date(p.servedAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "—"}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Kitchen Prep & Wastage Log */}
            <div
              id="prep-log"
              className="shadow-card h-fit rounded-[12px] border bg-[#fdfbf7] p-6 lg:col-span-5"
            >
              <div className="flex items-center gap-2">
                <ChefHat className="h-4 w-4 text-[#b84a27]" strokeWidth={1.5} />
                <h2 className="text-[16px] font-medium text-[#1f1b16]">
                  Batch prep &amp; wastage log
                </h2>
              </div>
              <p className="mt-1 text-[13px] text-[#7b7266]">
                Record total plates prepared and measured leftover weight for{" "}
                {MEAL_LABELS[activeSlot.mealType].toLowerCase()}.
              </p>

              <form onSubmit={handlePrepSubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e554a]">
                      Plates prepared
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={prepared}
                      onChange={(e) => setPrepared(e.target.value)}
                      className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-3 font-mono text-[13px] tabular-nums text-[#1f1b16]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#5e554a]">
                      Wastage (kg)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={wastageKg}
                      onChange={(e) => setWastageKg(e.target.value)}
                      className="focus-ring mt-1 h-9 w-full rounded-[8px] border bg-[#f7f4ee] px-3 font-mono text-[13px] tabular-nums text-[#1f1b16]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#5e554a]">
                    Supervisor notes
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Note counter flow, refills, or surplus handling"
                    className="focus-ring mt-1 w-full rounded-[8px] border bg-[#f7f4ee] p-3 text-[13px] text-[#1f1b16] placeholder:text-[#7b7266]"
                  />
                </div>

                {prepSaved && (
                  <div className="rounded-[8px] bg-[#16a34a]/10 px-3 py-2 text-[12px] text-[#15803d]">
                    {prepSaved}
                  </div>
                )}

                <button
                  type="submit"
                  className="focus-ring transition-ui h-9 w-full rounded-[8px] bg-[#1f1b16] px-4 text-[13px] font-medium text-[#fdfbf7] hover:bg-[#332c24] active:scale-[0.98]"
                >
                  Save kitchen log
                </button>
              </form>
            </div>
          </RevealSection>
        </>
      )}
    </AppShell>
  );
}
