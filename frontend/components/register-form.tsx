"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Flame,
  GraduationCap,
  Loader2,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { ApiError } from "@/lib/api/client";
import { useToast } from "@/components/toast-provider";
import { SpotlightSurface } from "@/components/motion-primitives";

const QUICK_DEPARTMENTS = [
  "Computer Science",
  "Electronics",
  "Mechanical",
  "Civil Engg",
  "Management",
  "Faculty Desk",
];

export function RegisterForm({ className = "" }: { className?: string }) {
  const router = useRouter();
  const { register } = useAuth();
  const toast = useToast();
  const [role, setRole] = useState<"student" | "faculty">("student");
  const [institutionalId, setInstitutionalId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void fetch("/api/v1/health").catch(() => {});
  }, []);

  const validId = institutionalId.trim().length >= 3;
  const validName = name.trim().length >= 2;
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const validPassword = password.length >= 6;
  const readyCount = [validId, validName, validEmail, validPassword].filter(
    Boolean
  ).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validEmail) {
      toast.error("Please enter a valid campus email address.", "Check Email");
      return;
    }
    setSubmitting(true);

    try {
      const user = await register({
        institutional_id: institutionalId.trim().toUpperCase(),
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        department:
          department.trim() ||
          (role === "faculty" ? "Faculty Member" : "Campus Student"),
      });
      toast.success(`Account created for ${user.name}!`, "Welcome to Saffron Table");
      router.push("/dashboard");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Registration failed. Please try again.",
        "Registration Failed"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <SpotlightSurface
        className={`rounded-[2rem] bg-[#1C1814]/95 backdrop-blur-xl border border-[#FAF6F0]/10 p-6 sm:p-8 shadow-2xl ${className}`}
      >
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F97316] to-[#F59E0B] text-[#0F0D0B] flex items-center justify-center shadow-lg shadow-[#F97316]/25">
              <Flame className="w-6 h-6 stroke-[2.3]" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF6F0] leading-none">
                Create Account
              </h1>
              <p className="text-xs text-[#B8AFA6] mt-1">
                One quick step — instant QR pre-orders
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#120F0D] border border-[#F59E0B]/30 text-[10px] font-bold text-[#FDE68A]">
            {readyCount}/4 ready
          </span>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[#120F0D] border border-[#FAF6F0]/10 mb-5">
          <button
            type="button"
            onClick={() => setRole("student")}
            className={`h-10 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              role === "student"
                ? "bg-[#F97316] text-[#0F0D0B] shadow"
                : "text-[#B8AFA6] hover:text-[#FAF6F0]"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Student
          </button>
          <button
            type="button"
            onClick={() => setRole("faculty")}
            className={`h-10 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              role === "faculty"
                ? "bg-[#F97316] text-[#0F0D0B] shadow"
                : "text-[#B8AFA6] hover:text-[#FAF6F0]"
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Faculty
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="reg-inst-id"
                className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#B8AFA6] mb-1.5"
              >
                <span>Institutional ID</span>
                {validId && <Check className="w-3.5 h-3.5 text-[#F97316]" />}
              </label>
              <input
                id="reg-inst-id"
                type="text"
                autoComplete="username"
                value={institutionalId}
                onChange={(e) => setInstitutionalId(e.target.value)}
                placeholder={
                  role === "student" ? "e.g. STU-2026-0912" : "e.g. FAC-2026-0210"
                }
                required
                className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 px-3.5 text-sm text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none focus:border-[#F97316]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-name"
                className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#B8AFA6] mb-1.5"
              >
                <span>Full Name</span>
                {validName && <Check className="w-3.5 h-3.5 text-[#F97316]" />}
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                required
                className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 px-3.5 text-sm text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#B8AFA6] mb-1.5"
            >
              <span>Campus Email</span>
              {validEmail && <Check className="w-3.5 h-3.5 text-[#F97316]" />}
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@campus.edu"
              required
              className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 px-4 text-sm text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <div>
            <label
              htmlFor="reg-dept"
              className="block text-xs font-semibold uppercase tracking-wider text-[#B8AFA6] mb-1.5"
            >
              Department (Tap or Type)
            </label>
            <input
              id="reg-dept"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Computer Science, Mechanical, etc."
              className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 px-4 text-sm text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none focus:border-[#F97316]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_DEPARTMENTS.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setDepartment(dept)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                    department === dept
                      ? "bg-[#F97316] text-[#0F0D0B]"
                      : "bg-[#120F0D] text-[#B8AFA6] hover:text-[#FAF6F0] border border-[#FAF6F0]/10"
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#B8AFA6] mb-1.5"
            >
              <span>Password</span>
              <span
                className={`text-[10px] font-bold ${
                  validPassword ? "text-[#F59E0B]" : "text-[#78716C]"
                }`}
              >
                {validPassword ? "✓ 6+ chars" : "Min 6 characters"}
              </span>
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                required
                className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 pl-4 pr-11 text-sm text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none focus:border-[#F97316]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1.5 w-8 h-8 rounded-full flex items-center justify-center text-[#B8AFA6] hover:text-[#FDE68A] hover:bg-[#29221B] transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-13 mt-2 rounded-full bg-[#FAF6F0] text-[#0F0D0B] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#FDE68A] active:scale-[0.99] transition-all cursor-pointer shadow-lg disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating Account...</span>
              </>
            ) : (
              <>
                <span>
                  Create {role === "student" ? "Student" : "Faculty"} Account
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#FAF6F0]/10 flex items-center justify-between text-xs text-[#B8AFA6]">
          <Link href="/" className="hover:text-[#FDE68A]">
            ← Welcome
          </Link>
          <span>
            Already registered?{" "}
            <Link
              href="/login"
              className="text-[#F97316] font-bold hover:text-[#FDE68A]"
            >
              Sign in
            </Link>
          </span>
        </div>
      </SpotlightSurface>
    </motion.div>
  );
}
