"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChefHat,
  ClipboardList,
  Clock,
  Flame,
  LayoutDashboard,
  LogOut,
  QrCode,
  Recycle,
  ShieldCheck,
  ShoppingCart,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { motion } from "motion/react";
import { useKitchenStore } from "@/lib/kitchen-store";
import { useKitchenAuth } from "@/lib/auth/auth-context";
import { AuroraBackdrop } from "@/components/motion-primitives";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, adminOnly: false },
  { href: "/production", label: "Demand & Prep", icon: ClipboardList, adminOnly: false },
  { href: "/tokens", label: "Tokens & Queue", icon: QrCode, adminOnly: false },
  { href: "/counter-orders", label: "Counter POS", icon: ShoppingCart, adminOnly: false },
  { href: "/waste", label: "Waste & Surplus", icon: Recycle, adminOnly: false },
  { href: "/menus", label: "Menus & Slots", icon: UtensilsCrossed, adminOnly: false },
  { href: "/analytics", label: "Analytics", icon: BarChart3, adminOnly: false },
  { href: "/users", label: "Users & Staff", icon: Users, adminOnly: true },
];

const MOBILE_NAV = [
  { href: "/dashboard", label: "Ops", icon: LayoutDashboard },
  { href: "/tokens", label: "Tokens", icon: QrCode },
  { href: "/counter-orders", label: "POS", icon: ShoppingCart },
  { href: "/production", label: "Prep", icon: ClipboardList },
  { href: "/menus", label: "Menus", icon: UtensilsCrossed },
  { href: "/waste", label: "Waste", icon: Recycle },
];

export function KitchenShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user: authUser, logout } = useKitchenAuth();
  const { staffRole, setStaffRole, staffName, tokens, menus } = useKitchenStore();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  const activeRole = authUser?.role ?? staffRole;
  const displayName = authUser?.name ?? staffName;
  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || activeRole === "admin" || authUser?.role === "admin"
  );

  const pendingTokens = tokens.filter((t) => t.status !== "collected").length;
  const activeMenu =
    menus.find((m) => m.status === "open") ?? menus[0] ?? null;

  return (
    <AuroraBackdrop className="min-h-screen bg-[#0F0D0B] text-[#FAF6F0] flex flex-col lg:flex-row">

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#161310]/95 backdrop-blur-xl border-r border-[#FAF6F0]/10 p-5 justify-between z-30">
        <div className="space-y-6">
          <Link href="/dashboard" className="flex items-center gap-3 px-2 group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F97316] to-[#F59E0B] text-[#0F0D0B] flex items-center justify-center shadow-[0_8px_22px_rgba(249,115,22,0.3)] transition-transform group-hover:scale-105">
              <Flame className="w-6 h-6" />
            </div>
            <div>
              <p className="font-display text-2xl font-bold tracking-wide text-[#FAF6F0] leading-none">
                SAFFRON OPS
              </p>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#F59E0B] font-semibold">
                Kitchen &amp; Counter
              </p>
            </div>
          </Link>

          {/* Active Shift / Role Toggle */}
          <div className="rounded-3xl bg-[#1C1814] border border-[#FAF6F0]/10 p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs px-1">
              <span className="text-[#B8AFA6]">Operator View</span>
              <span className="text-[#FDE68A] font-semibold capitalize">
                {activeRole}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 bg-[#120F0D] rounded-full p-1">
              <button
                type="button"
                onClick={() => setStaffRole("kitchen")}
                className={`py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  staffRole === "kitchen"
                    ? "bg-[#F97316] text-[#0F0D0B]"
                    : "text-[#B8AFA6] hover:text-[#FAF6F0]"
                }`}
              >
                Kitchen Staff
              </button>
              <button
                type="button"
                onClick={() => setStaffRole("admin")}
                className={`py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  staffRole === "admin"
                    ? "bg-[#FDE68A] text-[#0F0D0B]"
                    : "text-[#B8AFA6] hover:text-[#FAF6F0]"
                }`}
              >
                Admin
              </button>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    active
                      ? "bg-[#FAF6F0] text-[#0F0D0B] font-bold shadow-md"
                      : "text-[#D6CFC7] hover:bg-[#1C1814] hover:text-[#FAF6F0]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.href === "/tokens" && pendingTokens > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        active
                          ? "bg-[#F97316] text-[#0F0D0B]"
                          : "bg-[#F97316] text-[#0F0D0B]"
                      }`}
                    >
                      {pendingTokens}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Status Card */}
        <div className="rounded-3xl bg-[#1C1814] border border-[#FAF6F0]/10 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#FDE68A]">
            <div className="flex items-center gap-2 font-semibold truncate">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#F97316]" />
              <span className="truncate">{displayName}</span>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Sign Out"
              className="w-7 h-7 rounded-full bg-[#120F0D] text-[#FDA4AF] hover:bg-[#F43F5E]/20 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-[#B8AFA6] leading-relaxed">
            Live Demand Sync Active • Pre-order cutoff enforces zero blind
            cooking.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen pb-24 lg:pb-8 relative z-10">
        {/* Top Ops Header */}
        <header className="sticky top-0 z-20 bg-[#0F0D0B]/90 backdrop-blur-xl border-b border-[#FAF6F0]/10 px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="lg:hidden w-9 h-9 rounded-full bg-gradient-to-br from-[#F97316] to-[#F59E0B] text-[#0F0D0B] flex items-center justify-center">
              <ChefHat className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#F97316] font-bold">
                Campus Dining Operations
              </p>
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#FAF6F0] leading-none">
                {activeMenu ? (
                  <>
                    {activeMenu.title} ({activeMenu.date})
                  </>
                ) : (
                  "Kitchen Control Center"
                )}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-[#1C1814] border border-[#FAF6F0]/10 px-3.5 py-1.5 text-xs text-[#D6CFC7]">
              <Clock className="w-3.5 h-3.5 text-[#F97316]" />
              {activeMenu ? (
                <span>
                  Window: {activeMenu.openTime} – {activeMenu.closeTime}
                </span>
              ) : (
                <span>No menu active</span>
              )}
            </div>
            <Link
              href="/tokens"
              className="rounded-full bg-[#F97316] text-[#0F0D0B] px-3.5 py-1.5 text-xs font-bold hover:bg-[#F59E0B] transition-colors shadow"
            >
              Verify QR ({pendingTokens})
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Sign Out"
              className="lg:hidden w-9 h-9 rounded-full bg-[#1C1814] border border-[#FAF6F0]/10 text-[#FDA4AF] flex items-center justify-center cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-6"
        >
          {children}
        </motion.main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-3 inset-x-3 z-40 rounded-full bg-[#1C1814]/95 backdrop-blur-xl border border-[#FAF6F0]/15 px-2 py-2 flex items-center justify-between shadow-2xl overflow-x-auto no-scrollbar">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1.5 rounded-full transition-all shrink-0 ${
                active
                  ? "bg-[#FAF6F0] text-[#0F0D0B] px-3 py-1.5 font-bold"
                  : "text-[#B8AFA6] px-2.5 py-1.5"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  active ? "bg-[#F97316] text-[#0F0D0B]" : ""
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </span>
              {active && <span className="text-[11px]">{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </AuroraBackdrop>
  );
}
