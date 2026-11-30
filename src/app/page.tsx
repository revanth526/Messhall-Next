import Link from "next/link";
import { ArrowRight, Clock, UtensilsCrossed, ShieldCheck, ReceiptText } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { BrandMark } from "@/components/BrandMark";
import { RevealSection } from "@/components/RevealSection";
import { formatDisplayDate, MEAL_LABELS, MEAL_ORDER, toDateKey } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const sessionUser = await getSessionUser();
  const today = toDateKey();

  let todaySlots: Array<{
    id: string;
    mealType: "BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER";
    title: string;
    items: string[];
    servingWindow: string;
    rebateValue: number;
    calories: number;
  }> = [];
  let dbConnected = true;

  try {
    const rawSlots = await prisma.menuSlot.findMany({
      where: { serviceDate: today },
    });
    rawSlots.sort((a, b) => MEAL_ORDER[a.mealType] - MEAL_ORDER[b.mealType]);
    todaySlots = rawSlots;
  } catch {
    dbConnected = false;
  }

  const portalHref =
    sessionUser?.role === "ADMIN"
      ? "/admin"
      : sessionUser?.role === "STAFF"
      ? "/staff"
      : sessionUser?.role === "STUDENT"
      ? "/student"
      : "/login";

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16]">
      {/* Quiet Top Navigation */}
      <header className="border-b bg-[#f7f4ee]/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="focus-ring rounded-[8px]">
            <BrandMark />
          </Link>

          <nav className="hidden items-center gap-8 text-[14px] text-[#5e554a] md:flex">
            <a href="#today-board" className="transition-ui hover:text-[#1f1b16]">
              Today&apos;s board
            </a>
            <a href="#workflows" className="transition-ui hover:text-[#1f1b16]">
              Workflows
            </a>
            <Link href="/login" className="transition-ui hover:text-[#1f1b16]">
              Portals
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            {sessionUser ? (
              <Link
                href={portalHref}
                className="focus-ring transition-ui inline-flex h-9 items-center gap-2 rounded-[8px] bg-[#b84a27] px-4 text-[14px] font-medium text-[#fdfbf7] hover:bg-[#9e3d1e]"
              >
                <span>Open {sessionUser.role.toLowerCase()} portal</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="focus-ring transition-ui hidden text-[14px] text-[#5e554a] hover:text-[#1f1b16] sm:inline-block"
                >
                  Sign in
                </Link>
                <Link
                  href="/login"
                  className="focus-ring transition-ui inline-flex h-9 items-center rounded-[8px] bg-[#b84a27] px-4 text-[14px] font-medium text-[#fdfbf7] hover:bg-[#9e3d1e]"
                >
                  Open portal
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section: Asymmetric Split with Live Product Board */}
      <section className="mx-auto max-w-[1280px] px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Left Copy Column */}
          <div className="animate-enter lg:col-span-6">
            <div className="inline-flex items-center gap-2 font-mono text-[12px] text-[#7b7266]">
              <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
              <span>{formatDisplayDate(today)} dining ledger</span>
            </div>

            <h1 className="mt-4 font-serif text-[40px] leading-[1.05] font-normal tracking-[-0.025em] text-[#1f1b16] sm:text-[52px] lg:text-[60px]">
              Campus dining, planned before the stove lights up
            </h1>

            <p className="mt-5 max-w-[34rem] text-[18px] leading-[1.55] text-[#5e554a]">
              Students opt out of meals they will skip, kitchen staff verify
              passes at the counter in seconds, and monthly rebates settle on
              one shared ledger.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={portalHref}
                className="focus-ring transition-ui inline-flex h-11 items-center gap-2 rounded-[8px] bg-[#b84a27] px-5 text-[15px] font-medium text-[#fdfbf7] hover:bg-[#9e3d1e] active:scale-[0.98]"
              >
                <span>{sessionUser ? "Go to your workspace" : "Sign in to Messhall"}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
              <a
                href="#today-board"
                className="focus-ring transition-ui inline-flex h-11 items-center rounded-[8px] border bg-[#efe9df] px-5 text-[15px] font-medium text-[#1f1b16] hover:bg-[#ebe3d6]"
              >
                View today&apos;s menu
              </a>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 border-t pt-6">
              <div>
                <div className="text-[12px] text-[#7b7266]">Student pass</div>
                <div className="mt-1 text-[15px] font-medium text-[#1f1b16]">
                  QR &amp; instant skip
                </div>
              </div>
              <div>
                <div className="text-[12px] text-[#7b7266]">Counter check-in</div>
                <div className="mt-1 text-[15px] font-medium text-[#1f1b16]">
                  Roll or pass code
                </div>
              </div>
              <div>
                <div className="text-[12px] text-[#7b7266]">Monthly ledger</div>
                <div className="mt-1 text-[15px] font-medium text-[#1f1b16]">
                  Automated rebates
                </div>
              </div>
            </div>
          </div>

          {/* Right Live Product Moment: Today's Kitchen Board */}
          <div id="today-board" className="animate-enter lg:col-span-6">
            <div className="shadow-float card-lift overflow-hidden rounded-[16px] border bg-[#fdfbf7]">
              <div className="flex items-center justify-between border-b bg-[#efe9df]/60 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <UtensilsCrossed className="h-4 w-4 text-[#b84a27]" strokeWidth={1.5} />
                  <span className="text-[14px] font-medium text-[#1f1b16]">
                    Today&apos;s dining board
                  </span>
                </div>
                <span className="font-mono text-[12px] text-[#7b7266]">
                  {today}
                </span>
              </div>

              <div className="divide-y">
                {!dbConnected ? (
                  <div className="p-6 text-[14px] text-[#5e554a]">
                    <p className="font-medium text-[#1f1b16]">
                      Database connection pending
                    </p>
                    <p className="mt-1.5 leading-relaxed text-[#7b7266]">
                      Configure PostgreSQL in <code className="font-mono text-[12px]">.env</code>{" "}
                      and run <code className="font-mono text-[12px]">prisma db push</code> and{" "}
                      <code className="font-mono text-[12px]">prisma db seed</code> to load live
                      daily menus.
                    </p>
                  </div>
                ) : todaySlots.length === 0 ? (
                  <div className="p-6 text-[14px] text-[#7b7266]">
                    No meal slots have been published for {today} yet. Admins can
                    publish today&apos;s schedule from the admin console.
                  </div>
                ) : (
                  todaySlots.map((slot) => (
                    <div key={slot.id} className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-[15px] font-medium text-[#1f1b16]">
                              {MEAL_LABELS[slot.mealType]}
                            </span>
                            <span className="font-mono text-[12px] text-[#7b7266]">
                              {slot.servingWindow}
                            </span>
                          </div>
                          <div className="mt-1 text-[14px] text-[#5e554a]">
                            {slot.title}
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-mono text-[12px] tabular-nums text-[#7b7266]">
                          <div>{slot.calories} kcal</div>
                          <div className="text-[#15803d]">
                            ₹{slot.rebateValue} rebate
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {slot.items.map((dish) => (
                          <span
                            key={dish}
                            className="rounded-[6px] border bg-[#f7f4ee] px-2.5 py-1 text-[12px] text-[#5e554a]"
                          >
                            {dish}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="ticket-divider flex items-center justify-between bg-[#f7f4ee]/70 px-5 py-3 text-[12px] text-[#7b7266]">
                <span>Kaveri, Narmada &amp; Godavari Dining Hall</span>
                <span className="font-mono">PASS-SYNC ACTIVE</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflows Section: Structured around real roles */}
      <RevealSection id="workflows" className="border-t bg-[#fdfbf7]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-[38rem]">
            <h2 className="font-serif text-[32px] leading-[1.15] font-normal tracking-[-0.02em] text-[#1f1b16] sm:text-[36px]">
              Three portals built around one daily service cycle
            </h2>
            <p className="mt-3 text-[16px] leading-[1.6] text-[#5e554a]">
              Every action in one portal updates the others immediately—from a
              student skipping dinner to the kitchen batch count and month-end
              rebate ledger.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-12">
            {/* Primary wide feature card */}
            <div className="card-lift rounded-[12px] border bg-[#f7f4ee] p-6 lg:col-span-6">
              <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border bg-[#fdfbf7]">
                <Clock className="h-4 w-4 text-[#b84a27]" strokeWidth={1.5} />
              </div>
              <h3 className="mt-4 text-[18px] font-medium text-[#1f1b16]">
                Student dining pass &amp; meal rebates
              </h3>
              <p className="mt-2 text-[14px] leading-[1.6] text-[#5e554a]">
                Inspect the weekly menu, carry a scannable QR meal pass at the
                serving counter, opt out of upcoming meals to receive an instant
                rebate credit, and log meal quality feedback.
              </p>
              <div className="mt-5 font-mono text-[12px] text-[#7b7266]">
                Sign in with college roll number
              </div>
            </div>

            {/* Staff card */}
            <div className="card-lift rounded-[12px] border bg-[#f7f4ee] p-6 lg:col-span-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border bg-[#fdfbf7]">
                <ShieldCheck className="h-4 w-4 text-[#b84a27]" strokeWidth={1.5} />
              </div>
              <h3 className="mt-4 text-[18px] font-medium text-[#1f1b16]">
                Staff counter check-in
              </h3>
              <p className="mt-2 text-[14px] leading-[1.6] text-[#5e554a]">
                Verify passes by code or roll number, prevent double-serving,
                and record batch prep and plate wastage after service.
              </p>
              <div className="mt-5 font-mono text-[12px] text-[#7b7266]">
                ajay07@gmail.com
              </div>
            </div>

            {/* Admin card */}
            <div className="card-lift rounded-[12px] border bg-[#f7f4ee] p-6 lg:col-span-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border bg-[#fdfbf7]">
                <ReceiptText className="h-4 w-4 text-[#b84a27]" strokeWidth={1.5} />
              </div>
              <h3 className="mt-4 text-[18px] font-medium text-[#1f1b16]">
                Admin ledger &amp; menus
              </h3>
              <p className="mt-2 text-[14px] leading-[1.6] text-[#5e554a]">
                Publish upcoming meal menus, compare expected vs. served
                headcounts, monitor wastage, and review student feedback.
              </p>
              <div className="mt-5 font-mono text-[12px] text-[#7b7266]">
                rkrevanth07@gmail.com
              </div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* Quiet Footer */}
      <footer className="border-t bg-[#f7f4ee]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-4 py-8 text-[13px] text-[#7b7266] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <BrandMark size="sm" />
          <div className="flex items-center gap-6">
            <Link href="/login" className="transition-ui hover:text-[#1f1b16]">
              Portal sign in
            </Link>
            <span>Campus Dining Operations</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
