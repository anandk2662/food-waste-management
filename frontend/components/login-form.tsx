"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Leaf,
  Loader2,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { ApiError } from "@/lib/api/client";
import { useToast } from "@/components/toast-provider";
import { SpotlightSurface } from "@/components/motion-primitives";

export function LoginForm({ className = "" }: { className?: string }) {
  const router = useRouter();
  const { login } = useAuth();
  const toast = useToast();
  const [roleHint, setRoleHint] = useState<"student" | "faculty">("student");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Silently wake up backend & Neon pool while user enters credentials.
  useEffect(() => {
    void fetch("/api/v1/health").catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return;
    setSubmitting(true);

    try {
      const user = await login(identifier.trim(), password);
      toast.success(`Signed in as ${user.name}`, "Welcome Back");
      router.push("/dashboard");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Sign in failed. Please try again.",
        "Sign In Failed"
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
        className={`rounded-[2rem] bg-[#162A17]/95 backdrop-blur-xl border border-[#90A955]/25 p-6 sm:p-8 shadow-2xl ${className}`}
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-[#90A955] text-[#0D1B0E] flex items-center justify-center shadow-lg shadow-[#90A955]/20">
            <Leaf className="w-6 h-6 stroke-[2.3]" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none">
              Campus Sign In
            </h1>
            <p className="text-xs text-[#9CB092] mt-1">
              Enter your institutional ID or campus email
            </p>
          </div>
        </div>

        {/* Role Selector Pills (no prefilled credentials) */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[#0D1B0E] border border-[#90A955]/15 mb-6">
          <button
            type="button"
            onClick={() => setRoleHint("student")}
            className={`h-10 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              roleHint === "student"
                ? "bg-[#90A955] text-[#0D1B0E] shadow"
                : "text-[#9CB092] hover:text-white"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Student
          </button>
          <button
            type="button"
            onClick={() => setRoleHint("faculty")}
            className={`h-10 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              roleHint === "faculty"
                ? "bg-[#90A955] text-[#0D1B0E] shadow"
                : "text-[#9CB092] hover:text-white"
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Faculty
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="institutional-id"
              className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092] mb-2"
            >
              Institutional ID or Campus Email
            </label>
            <input
              id="institutional-id"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={
                roleHint === "student"
                  ? "Enter Student ID or email"
                  : "Enter Faculty ID or email"
              }
              required
              className="w-full h-12 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 px-4 text-sm text-white placeholder:text-[#5F7358] focus:outline-none focus:border-[#90A955]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092]"
              >
                Password
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#90A955]">
                <ShieldCheck className="w-3 h-3" />
                Cookie Session
              </span>
            </div>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full h-12 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 pl-4 pr-11 text-sm text-white placeholder:text-[#5F7358] focus:outline-none focus:border-[#90A955]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-2 w-8 h-8 rounded-full flex items-center justify-center text-[#9CB092] hover:text-[#E9F4A3] hover:bg-[#192F1A] transition-colors cursor-pointer"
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
            className="w-full h-13 mt-2 rounded-full bg-white text-[#132613] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#E9F4A3] active:scale-[0.99] transition-all cursor-pointer shadow-lg disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#90A955]/15 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9CB092]">
          <Link href="/" className="hover:text-[#E9F4A3]">
            ← Welcome
          </Link>
          <span>
            New on campus?{" "}
            <Link
              href="/register"
              className="text-[#E9F4A3] font-bold hover:underline underline-offset-4"
            >
              Create account
            </Link>
          </span>
        </div>
      </SpotlightSurface>
    </motion.div>
  );
}
