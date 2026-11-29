"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChefHat,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import {
  useKitchenAuth,
  type KitchenPortalState,
} from "@/lib/auth/auth-context";
import { ApiError } from "@/lib/api/client";
import { useKitchenStore } from "@/lib/kitchen-store";
import { useToast } from "@/components/toast-provider";

const PORTAL_OPTIONS: {
  id: KitchenPortalState;
  label: string;
  sampleId: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "kitchen", label: "Kitchen Staff", sampleId: "KTN-CHEF-04", icon: ChefHat },
  { id: "counter", label: "Counter Person", sampleId: "CNT-POS-01", icon: ShoppingBag },
  { id: "admin", label: "Admin", sampleId: "ADM-OPS-01", icon: ShieldCheck },
];

export function LoginForm({ className = "" }: { className?: string }) {
  const router = useRouter();
  const { login } = useKitchenAuth();
  const { setStaffRole } = useKitchenStore();
  const toast = useToast();
  const [portalState, setPortalState] = useState<KitchenPortalState>("kitchen");
  const [staffId, setStaffId] = useState("KTN-CHEF-04");
  const [password, setPassword] = useState("password123");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handlePortalSwitch = (next: KitchenPortalState, sampleId: string) => {
    setPortalState(next);
    setStaffId(sampleId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const signedIn = await login(staffId.trim(), password, portalState);
      setStaffRole(signedIn.role === "admin" ? "admin" : "kitchen");
      toast.success(
        `Signed in as ${signedIn.name} (${portalState})`,
        "Staff Session Active"
      );
      router.push(portalState === "counter" ? "/counter-orders" : "/dashboard");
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
    <div
      className={`rounded-[2rem] bg-[#162A17] border border-[#90A955]/25 p-6 sm:p-8 shadow-2xl ${className}`}
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-[#90A955] text-[#0D1B0E] flex items-center justify-center">
          <ChefHat className="w-6 h-6 stroke-[2.2]" />
        </div>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none">
            Kitchen & Counter Ops
          </h1>
          <p className="text-xs text-[#9CB092] mt-1">
            Unified auth endpoint • Select your operational state
          </p>
        </div>
      </div>

      {/* 3-Way Portal State Switcher */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-[#0D1B0E] border border-[#90A955]/15 mb-6">
        {PORTAL_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = portalState === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handlePortalSwitch(opt.id, opt.sampleId)}
              className={`h-10 rounded-full text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer px-2 ${
                active
                  ? opt.id === "admin"
                    ? "bg-[#E9F4A3] text-[#132613]"
                    : "bg-[#90A955] text-[#0D1B0E]"
                  : "text-[#9CB092] hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="staff-id"
            className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092] mb-2"
          >
            Staff Institutional ID or Email
          </label>
          <input
            id="staff-id"
            type="text"
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
            required
            className="w-full h-12 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 px-4 text-sm text-white focus:outline-none focus:border-[#90A955]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="staff-password"
              className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092]"
            >
              Password
            </label>
            <span className="text-[11px] text-[#90A955] capitalize">
              Portal: {portalState}
            </span>
          </div>
          <div className="relative">
            <input
              id="staff-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full h-12 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 pl-4 pr-11 text-sm text-white focus:outline-none focus:border-[#90A955]"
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
          className="w-full h-13 mt-2 rounded-full bg-white text-[#132613] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#E9F4A3] transition-colors cursor-pointer shadow-lg disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying...</span>
            </>
          ) : (
            <>
              <span>
                Sign In as{" "}
                {PORTAL_OPTIONS.find((o) => o.id === portalState)?.label}
              </span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-5 pt-4 border-t border-[#90A955]/15 text-center text-[11px] text-[#9CB092]">
        Staff & counter accounts are provisioned by Canteen Admins in{" "}
        <span className="text-[#E9F4A3] font-semibold">Users & Staff</span>.
      </p>
    </div>
  );
}
