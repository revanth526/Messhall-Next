"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { safeFetchJson } from "@/lib/http";

const PORTAL_GUIDES = [
  {
    role: "Student",
    identifierLabel: "College roll number",
    example: "24CS041",
    note: "Meal pass, opt-out rebates & feedback",
  },
  {
    role: "Staff",
    identifierLabel: "Staff email",
    example: "ajay07@gmail.com",
    note: "Counter check-in & kitchen prep logs",
  },
  {
    role: "Admin",
    identifierLabel: "Admin email",
    example: "rkrevanth07@gmail.com",
    note: "Menu publishing, analytics & ledger",
  },
];

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const justRegistered = searchParams.get("registered") === "1";
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitCredentials(
    targetIdentifier: string,
    targetPassword: string
  ) {
    if (loading) return;
    setError(null);
    setLoading(true);

    const result = await safeFetchJson<{ user?: { role?: string } }>(
      "/api/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: targetIdentifier.trim(),
          password: targetPassword,
        }),
      }
    );

    if (!result.ok || !result.data) {
      setError(result.error || "Sign in failed");
      setLoading(false);
      return;
    }

    const role = result.data.user?.role;
    if (role === "ADMIN") router.replace("/admin");
    else if (role === "STAFF") router.replace("/staff");
    else router.replace("/student");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitCredentials(identifier, password);
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f7f4ee] px-4 py-8 text-[#1f1b16]">
      <div className="mx-auto w-full max-w-[1040px]">
        <Link
          href="/"
          className="focus-ring transition-ui inline-flex items-center gap-2 rounded-[8px] px-2 py-1 text-[14px] text-[#5e554a] hover:text-[#1f1b16]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          <span>Back to dining board</span>
        </Link>
      </div>

      <div className="mx-auto my-8 grid w-full max-w-[880px] gap-8 lg:grid-cols-12 lg:items-start">
        {/* Sign-in Card */}
        <div className="shadow-card rounded-[16px] border bg-[#fdfbf7] p-6 sm:p-8 lg:col-span-7">
          <BrandMark />
          <h1 className="mt-6 font-serif text-[28px] leading-[1.15] font-normal text-[#1f1b16]">
            Sign in to your dining portal
          </h1>
          <p className="mt-2 text-[14px] text-[#5e554a]">
            Students sign in with their college roll number. Staff and
            administrators sign in with their email address.
          </p>

          {justRegistered && (
            <div className="mt-4 rounded-[8px] border border-[#16a34a]/20 bg-[#16a34a]/10 px-3 py-2 text-[13px] text-[#15803d]">
              Account created. Sign in using your college roll number and password.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="identifier"
                className="block text-[13px] font-medium text-[#1f1b16]"
              >
                Roll number or email
              </label>
              <input
                id="identifier"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. 24CS041 or name@gmail.com"
                className="focus-ring transition-ui mt-1.5 h-10 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266]"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-[13px] font-medium text-[#1f1b16]"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="focus-ring transition-ui mt-1.5 h-10 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16]"
              />
            </div>

            {error && (
              <div className="rounded-[8px] border border-[#dc2626]/20 bg-[#dc2626]/8 px-3 py-2 text-[13px] text-[#dc2626]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="focus-ring transition-ui inline-flex h-10 w-full items-center justify-center gap-2 rounded-[8px] bg-[#b84a27] px-4 text-[14px] font-medium text-[#fdfbf7] hover:bg-[#9e3d1e] active:scale-[0.98] disabled:opacity-60"
            >
              <span>{loading ? "Signing in" : "Sign in"}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </form>

          <div className="mt-5 border-t pt-4 text-[13px] text-[#5e554a]">
            New student?{" "}
            <Link
              href="/register"
              className="font-medium text-[#b84a27] hover:underline"
            >
              Register with your roll number
            </Link>
          </div>
        </div>

        {/* Accepted Identifiers Guide */}
        <div className="rounded-[16px] border bg-[#efe9df]/60 p-6 lg:col-span-5">
          <div className="text-[14px] font-medium text-[#1f1b16]">
            Accepted login identifiers
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-[#5e554a]">
            Select a role below to pre-fill its identifier format, then enter
            your password.
          </p>

          <div className="mt-4 space-y-2.5">
            {PORTAL_GUIDES.map((guide) => (
              <button
                key={guide.role}
                type="button"
                disabled={loading}
                onClick={() => {
                  setIdentifier(guide.example);
                  setError(null);
                }}
                className="focus-ring transition-ui flex w-full items-center justify-between rounded-[10px] border bg-[#fdfbf7] p-3.5 text-left hover:border-[#b84a27]/40 active:scale-[0.99]"
              >
                <div>
                  <div className="text-[14px] font-medium text-[#1f1b16]">
                    {guide.role} · {guide.identifierLabel}
                  </div>
                  <div className="mt-0.5 font-mono text-[12px] text-[#7b7266]">
                    {guide.example}
                  </div>
                  <div className="mt-0.5 text-[12px] text-[#5e554a]">
                    {guide.note}
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[#7b7266]"
                  strokeWidth={1.5}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1040px] text-center text-[12px] text-[#7b7266]">
        Messhall · Campus Dining &amp; Kitchen Operations
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginFormContent />
    </Suspense>
  );
}
