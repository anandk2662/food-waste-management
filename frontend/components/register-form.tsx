"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Leaf,
  Loader2,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { ApiError } from "@/lib/api/client";
import { useToast } from "@/components/toast-provider";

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const user = await register({
        institutional_id: institutionalId.trim(),
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        department: department.trim(),
      });
      toast.success(`Account created for ${user.name}!`, "Welcome to Verdant");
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
    <div
      className={`rounded-[2rem] bg-[#162A17] border border-[#90A955]/25 p-6 sm:p-8 shadow-2xl ${className}`}
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 rounded-2xl bg-[#90A955] text-[#0D1B0E] flex items-center justify-center">
          <Leaf className="w-6 h-6 stroke-[2.3]" />
        </div>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none">
            Create Campus Account
          </h1>
          <p className="text-xs text-[#9CB092] mt-1">
            Register as a Student or Faculty member to pre-order meals
          </p>
        </div>
      </div>

      {/* Role Selector */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[#0D1B0E] border border-[#90A955]/15 mb-5">
        <button
          type="button"
          onClick={() => setRole("student")}
          className={`h-10 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            role === "student"
              ? "bg-[#90A955] text-[#0D1B0E] shadow"
              : "text-[#9CB092] hover:text-white"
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
              ? "bg-[#90A955] text-[#0D1B0E] shadow"
              : "text-[#9CB092] hover:text-white"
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
              className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092] mb-1.5"
            >
              Institutional ID
            </label>
            <input
              id="reg-inst-id"
              type="text"
              value={institutionalId}
              onChange={(e) => setInstitutionalId(e.target.value)}
              placeholder={
                role === "student" ? "STU-2026-0912" : "FAC-2026-0210"
              }
              required
              className="w-full h-11 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 px-3.5 text-sm text-white placeholder:text-[#5F7358] focus:outline-none focus:border-[#90A955]"
            />
          </div>

          <div>
            <label
              htmlFor="reg-dept"
              className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092] mb-1.5"
            >
              Department
            </label>
            <input
              id="reg-dept"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Computer Science"
              className="w-full h-11 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 px-3.5 text-sm text-white placeholder:text-[#5F7358] focus:outline-none focus:border-[#90A955]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="reg-name"
            className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092] mb-1.5"
          >
            Full Name
          </label>
          <input
            id="reg-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Rivera"
            required
            className="w-full h-11 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 px-4 text-sm text-white placeholder:text-[#5F7358] focus:outline-none focus:border-[#90A955]"
          />
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092] mb-1.5"
          >
            Campus Email
          </label>
          <input
            id="reg-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex.rivera@campus.edu"
            required
            className="w-full h-11 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 px-4 text-sm text-white placeholder:text-[#5F7358] focus:outline-none focus:border-[#90A955]"
          />
        </div>

        <div>
          <label
            htmlFor="reg-password"
            className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092] mb-1.5"
          >
            Password (min 6 chars)
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              required
              className="w-full h-11 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 pl-4 pr-11 text-sm text-white placeholder:text-[#5F7358] focus:outline-none focus:border-[#90A955]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1.5 w-8 h-8 rounded-full flex items-center justify-center text-[#9CB092] hover:text-[#E9F4A3] hover:bg-[#192F1A] transition-colors cursor-pointer"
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
          className="w-full h-13 mt-2 rounded-full bg-white text-[#132613] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#E9F4A3] transition-colors cursor-pointer shadow-lg disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Creating Account...</span>
            </>
          ) : (
            <>
              <span>
                Register as {role === "student" ? "Student" : "Faculty"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-[#90A955]/15 flex items-center justify-between text-xs text-[#9CB092]">
        <Link href="/" className="hover:text-[#E9F4A3]">
          ← Back to Welcome
        </Link>
        <span>
          Already registered?{" "}
          <Link
            href="/login"
            className="text-[#90A955] font-bold hover:text-[#E9F4A3]"
          >
            Sign in
          </Link>
        </span>
      </div>
    </div>
  );
}
