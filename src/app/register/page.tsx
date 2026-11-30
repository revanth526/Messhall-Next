"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { safeFetchJson } from "@/lib/http";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    const result = await safeFetchJson("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        email,
        rollNumber,
        password,
        confirmPassword,
      }),
    });

    if (!result.ok) {
      setError(result.error || "Registration failed");
      setLoading(false);
      return;
    }

    router.replace("/login?registered=1");
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f7f4ee] px-4 py-8 text-[#1f1b16]">
      <div className="mx-auto w-full max-w-[1040px]">
        <Link
          href="/login"
          className="focus-ring transition-ui inline-flex items-center gap-2 rounded-[8px] px-2 py-1 text-[14px] text-[#5e554a] hover:text-[#1f1b16]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          <span>Back to sign in</span>
        </Link>
      </div>

      <div className="mx-auto my-8 w-full max-w-[520px]">
        <div className="shadow-card rounded-[16px] border bg-[#fdfbf7] p-6 sm:p-8">
          <BrandMark />
          <h1 className="mt-6 font-serif text-[28px] leading-[1.15] font-normal text-[#1f1b16]">
            Student account registration
          </h1>
          <p className="mt-2 text-[14px] text-[#5e554a]">
            Your college roll number and email must be pre-approved by the
            dining office.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="fullName"
                className="block text-[13px] font-medium text-[#1f1b16]"
              >
                Full name
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Deshmukh"
                className="focus-ring transition-ui mt-1.5 h-10 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="rollNumber"
                  className="block text-[13px] font-medium text-[#1f1b16]"
                >
                  College roll number
                </label>
                <input
                  id="rollNumber"
                  type="text"
                  required
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="e.g. 12410042"
                  className="focus-ring transition-ui mt-1.5 h-10 w-full rounded-[8px] border bg-[#f7f4ee] px-3 font-mono text-[13px] text-[#1f1b16] placeholder:font-sans placeholder:text-[#7b7266]"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-[13px] font-medium text-[#1f1b16]"
                >
                  College email address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@college.edu"
                  className="focus-ring transition-ui mt-1.5 h-10 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="focus-ring transition-ui mt-1.5 h-10 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16] placeholder:text-[#7b7266]"
                />
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-[13px] font-medium text-[#1f1b16]"
                >
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="focus-ring transition-ui mt-1.5 h-10 w-full rounded-[8px] border bg-[#f7f4ee] px-3 text-[14px] text-[#1f1b16]"
                />
              </div>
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
              <span>{loading ? "Creating account" : "Create student account"}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </form>

          <div className="mt-5 border-t pt-4 text-[13px] text-[#5e554a]">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-medium text-[#b84a27] hover:underline"
            >
              Sign in with your roll number
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1040px] text-center text-[12px] text-[#7b7266]">
        Messhall · Campus Dining &amp; Kitchen Operations
      </div>
    </div>
  );
}
