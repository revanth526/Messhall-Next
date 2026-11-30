"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  UtensilsCrossed,
  QrCode,
  ReceiptText,
  MessageSquare,
  ClipboardCheck,
  ChefHat,
  BarChart3,
  CalendarDays,
  LogOut,
  Menu,
  X,
  ArrowLeft,
} from "lucide-react";
import { BrandMark } from "./BrandMark";

export interface NavItem {
  label: string;
  href: string;
  icon:
    | "menu"
    | "pass"
    | "ledger"
    | "feedback"
    | "checkin"
    | "prep"
    | "analytics"
    | "schedule";
}

interface AppShellProps {
  user: {
    name: string;
    email: string;
    role: "STUDENT" | "STAFF" | "ADMIN";
    rollNumber?: string | null;
    hostelBlock?: string | null;
  };
  sectionLabel: string;
  navItems: NavItem[];
  children: React.ReactNode;
}

const ICONS = {
  menu: UtensilsCrossed,
  pass: QrCode,
  ledger: ReceiptText,
  feedback: MessageSquare,
  checkin: ClipboardCheck,
  prep: ChefHat,
  analytics: BarChart3,
  schedule: CalendarDays,
};

export function AppShell({
  user,
  sectionLabel,
  navItems,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Proceed to login even if network hiccups
    }
    router.replace("/login");
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex h-10 items-center justify-between px-2">
          <Link href="/" className="focus-ring rounded-[8px]">
            <BrandMark size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="focus-ring transition-ui rounded-[8px] p-1.5 text-[#7b7266] hover:bg-[#efe9df] active:scale-[0.97] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="mt-6 px-2 pb-2 text-[12px] font-medium text-[#7b7266]">
          {sectionLabel}
        </div>

        <nav className="flex flex-col gap-1" aria-label={sectionLabel}>
          {navItems.map((item) => {
            const Icon = ICONS[item.icon];
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`focus-ring transition-ui flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-[14px] ${
                  isActive
                    ? "bg-[#efe9df] font-medium text-[#1f1b16]"
                    : "text-[#5e554a] hover:bg-[#efe9df]/60 hover:text-[#1f1b16]"
                }`}
              >
                <span className="flex w-4 shrink-0 items-center justify-center">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-[#b84a27]" : "text-[#7b7266]"
                    }`}
                    strokeWidth={1.5}
                  />
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 px-2 pb-2 text-[12px] font-medium text-[#7b7266]">
          Workspace
        </div>
        <Link
          href="/"
          className="focus-ring transition-ui flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-[14px] text-[#5e554a] hover:bg-[#efe9df]/60 hover:text-[#1f1b16]"
        >
          <span className="flex w-4 shrink-0 items-center justify-center">
            <ArrowLeft className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
          </span>
          <span>Public dining board</span>
        </Link>
      </div>

      <div className="border-t pt-4">
        <div className="mb-3 px-2">
          <div className="truncate text-[14px] font-medium text-[#1f1b16]">
            {user.name}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[12px] text-[#7b7266]">
            {user.rollNumber ? (
              <span className="font-mono">{user.rollNumber}</span>
            ) : null}
            {user.hostelBlock ? (
              <span className="truncate">{user.hostelBlock}</span>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="focus-ring transition-ui flex h-9 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-[14px] text-[#5e554a] hover:bg-[#efe9df] hover:text-[#1f1b16] disabled:opacity-50"
        >
          <span className="flex w-4 shrink-0 items-center justify-center">
            <LogOut className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
          </span>
          <span>{signingOut ? "Signing out" : "Sign out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16]">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-[#fdfbf7]/95 px-4 backdrop-blur-sm lg:hidden">
        <Link href="/" className="focus-ring rounded-[8px]">
          <BrandMark size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="focus-ring transition-ui rounded-[8px] p-2 text-[#5e554a] hover:bg-[#efe9df] active:scale-[0.97]"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" strokeWidth={1.5} />
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-[#1f1b16]/25"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 border-r bg-[#fdfbf7]">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen">
        {/* Desktop Sidebar (240px) */}
        <aside className="hidden w-[240px] shrink-0 border-r bg-[#fdfbf7] lg:sticky lg:top-0 lg:block lg:h-screen">
          {sidebarContent}
        </aside>

        {/* Main Fluid Content capped at 1440px */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
