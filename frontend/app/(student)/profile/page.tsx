"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  GraduationCap,
  Leaf,
  LogIn,
  LogOut,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { StudentShell } from "@/components/student-shell";
import { useAuth } from "@/lib/auth/auth-context";
import { useStudentStore } from "@/lib/student-store";

export default function ProfilePage() {
  const router = useRouter();
  const { isAuthenticated, logout } = useAuth();
  const { user, switchUserRole, bookings } = useStudentStore();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="rounded-[2rem] bg-gradient-to-br from-[#233F21] to-[#162A17] border border-[#90A955]/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#E9F4A3] text-[#132613] font-display font-bold text-2xl sm:text-3xl flex items-center justify-center shrink-0">
              {user.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)}
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#90A955] text-[#0D1B0E] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3 h-3" />
                {user.role}
              </span>
              <h2 className="font-display text-3xl font-bold text-white mt-1">
                {user.name}
              </h2>
              <p className="text-xs text-[#C4D3BC]">
                {user.institutionalId} • {user.department}
              </p>
              <p className="text-xs text-[#90A955] mt-0.5">{user.email}</p>
            </div>
          </div>

          {!isAuthenticated && (
            <div className="flex items-center gap-2 p-1 rounded-full bg-[#0D1B0E] border border-[#90A955]/20 self-start sm:self-center">
              <button
                type="button"
                onClick={() => switchUserRole("student")}
                className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  user.role === "student"
                    ? "bg-[#90A955] text-[#0D1B0E]"
                    : "text-[#9CB092]"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                Student
              </button>
              <button
                type="button"
                onClick={() => switchUserRole("faculty")}
                className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  user.role === "faculty"
                    ? "bg-[#90A955] text-[#0D1B0E]"
                    : "text-[#9CB092]"
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Faculty
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-3xl bg-[#E9F4A3] text-[#132613] p-5">
            <Leaf className="w-6 h-6 text-[#4C762D] mb-2" />
            <p className="font-display text-4xl font-bold">
              {user.foodWasteSavedKg} kg
            </p>
            <p className="text-xs font-semibold text-[#233F21] mt-1">
              Estimated food waste prevented via pre-orders
            </p>
          </div>

          <div className="rounded-3xl bg-[#162A17] border border-[#90A955]/20 p-5">
            <Award className="w-6 h-6 text-[#90A955] mb-2" />
            <p className="font-display text-4xl font-bold text-white">
              {user.mealsPreordered}
            </p>
            <p className="text-xs text-[#9CB092] mt-1">
              Total pre-ordered campus meals ({bookings.length} recent)
            </p>
          </div>

          <div className="rounded-3xl bg-[#162A17] border border-[#90A955]/20 p-5">
            <ShieldCheck className="w-6 h-6 text-[#E9F4A3] mb-2" />
            <p className="font-display text-4xl font-bold text-white">
              {user.mealsPreordered > 0
                ? Math.round((user.onTimePickups / user.mealsPreordered) * 100)
                : 100}
              %
            </p>
            <p className="text-xs text-[#9CB092] mt-1">
              On-time token collection rate
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-[#162A17] border border-[#90A955]/20 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold text-white">
              Session & Preferences
            </h3>
            <p className="text-xs text-[#9CB092]">
              {isAuthenticated
                ? "Authenticated via campus session cookie."
                : "Not signed in — previewing sample data."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/feedback"
              className="h-10 px-4 rounded-full bg-[#233F21] text-[#E9F4A3] text-xs font-bold inline-flex items-center hover:bg-[#90A955] hover:text-[#0D1B0E] transition-colors"
            >
              My Feedback
            </Link>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="h-10 px-4 rounded-full bg-[#E87A64]/15 text-[#E87A64] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#E87A64]/25 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <Link
                href="/login"
                className="h-10 px-4 rounded-full bg-white text-[#132613] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#E9F4A3] transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
