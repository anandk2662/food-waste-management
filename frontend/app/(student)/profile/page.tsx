"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Building2,
  Flame,
  LogIn,
  LogOut,
  Mail,
  Recycle,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { StudentShell } from "@/components/student-shell";
import { useStudentStore } from "@/lib/student-store";
import { useAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/toast-provider";

export default function ProfilePage() {
  const { user, bookings } = useStudentStore();
  const { isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const toast = useToast();

  const onTimeRate = Math.round(
    (user.onTimePickups / Math.max(1, user.mealsPreordered)) * 100
  );

  const handleLogout = async () => {
    await logout();
    toast.info("Signed out cleanly. See you next meal!", "Session Ended");
    router.replace("/login");
  };

  return (
    <StudentShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F97316]">
            <UserCheck className="w-3.5 h-3.5" />
            Campus Dining Profile &amp; Sustainability Impact
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-0.5">
            {user.name}
          </h2>
        </div>

        {/* Identity Card */}
        <div className="rounded-[2rem] bg-[#141417] border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-lg">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#F97316] to-[#F59E0B] text-[#09090B] font-display text-2xl font-bold flex items-center justify-center shrink-0">
              {user.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#F97316] text-[#09090B] text-[10px] font-bold uppercase tracking-wider">
                  {user.role}
                </span>
                <span className="text-xs font-mono text-[#F59E0B]">
                  {user.institutionalId}
                </span>
              </div>
              <p className="text-xs text-[#E4E4E7] flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-[#F97316]" />
                {user.department}
              </p>
              <p className="text-xs text-[#A1A1AA] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#F97316]" />
                {user.email}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 px-4 py-3 text-xs text-[#E4E4E7] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#F97316]" />
            {isAuthenticated ? "Verified Campus SSO" : "Authenticated Campus Account"}
          </div>
        </div>

        {/* Sustainability KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-[2rem] bg-white text-[#09090B] p-5 space-y-2 shadow-lg">
            <Flame className="w-6 h-6 text-[#F97316]" />
            <p className="font-display text-4xl font-bold leading-none">
              {user.mealsPreordered}
            </p>
            <p className="text-xs font-bold uppercase tracking-wider text-[#202024]/80">
              Meals Pre-Ordered
            </p>
          </div>

          <div className="rounded-[2rem] bg-[#FDE68A] text-[#09090B] p-5 space-y-2 shadow-lg">
            <Recycle className="w-6 h-6 text-[#EA580C]" />
            <p className="font-display text-4xl font-bold leading-none">
              {user.foodWasteSavedKg} kg
            </p>
            <p className="text-xs font-bold uppercase tracking-wider text-[#202024]/80">
              Food Waste Avoided
            </p>
          </div>

          <div className="rounded-[2rem] bg-[#141417] border border-[#F97316]/30 text-white p-5 space-y-2 shadow-lg">
            <Award className="w-6 h-6 text-[#F97316]" />
            <p className="font-display text-4xl font-bold leading-none text-[#F97316]">
              {onTimeRate}%
            </p>
            <p className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
              On-Time QR Pickups
            </p>
          </div>
        </div>

        {/* Session Footer */}
        <div className="rounded-[2rem] bg-[#141417] border border-white/10 p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-white">
              Active Bookings: {bookings.length}
            </p>
            <p className="text-xs text-[#A1A1AA]">
              Pre-ordering before cutoff guarantees lower pricing and saves kitchen prep surplus.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/feedback"
              className="h-10 px-4 rounded-full bg-[#202024] text-white text-xs font-bold inline-flex items-center hover:bg-[#F97316] hover:text-[#09090B] transition-colors"
            >
              My Feedback
            </Link>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="h-10 px-4 rounded-full bg-[#F43F5E]/15 text-[#FDA4AF] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#F43F5E]/25 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <Link
                href="/login"
                className="h-10 px-4 rounded-full bg-white text-[#09090B] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#FDE68A] transition-colors"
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
