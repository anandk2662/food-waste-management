"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  BarChart3,
  ChefHat,
  ClipboardList,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  QrCode,
  Recycle,
  ShoppingCart,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { useKitchenAuth } from "@/lib/auth/auth-context";
import { useKitchenStore } from "@/lib/kitchen-store";

const KITCHEN_NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, adminOnly: false },
  { href: "/production", label: "Demand & Prep", icon: ClipboardList, adminOnly: false },
  { href: "/tokens", label: "Tokens & Queue", icon: QrCode, adminOnly: false },
  { href: "/counter-orders", label: "Counter POS", icon: ShoppingCart, adminOnly: false },
  { href: "/waste", label: "Waste & Surplus", icon: Recycle, adminOnly: false },
  { href: "/menus", label: "Menus & Slots", icon: UtensilsCrossed, adminOnly: false },
  { href: "/analytics", label: "Analytics", icon: BarChart3, adminOnly: false },
  { href: "/users", label: "Users & Staff", icon: Users, adminOnly: true },
];

const MOBILE_PILL_NAV = [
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
  const activeMenu = menus.find((m) => m.status !== "closed") ?? menus[0];

  const activeRole =
    authUser?.portal_state && authUser.portal_state !== "user"
      ? authUser.portal_state
      : staffRole;
  const activeName = authUser ? authUser.name : staffName;

  const visibleNav = KITCHEN_NAV.filter(
    (item) => !item.adminOnly || activeRole === "admin" || authUser?.role === "admin"
  );

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const pendingTokensCount = tokens.filter(
    (t) => t.status === "ordered" || t.status === "preparing" || t.status === "ready"
  ).length;

  return (
    <div className="min-h-screen bg-[#0D1B0E] text-[#F4F7EF] flex flex-col lg:flex-row">
      {/* Desktop Fixed Sidebar (Mainly Desktop Responsive) */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#112212] border-r border-[#90A955]/15 px-5 py-6 justify-between z-30">
        <div className="space-y-7">
          {/* Brand */}
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-2xl bg-[#90A955] text-[#0D1B0E] flex items-center justify-center shadow-lg shadow-[#90A955]/20">
              <ChefHat className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <p className="font-display text-2xl font-bold tracking-tight leading-none text-white">
                VERDANT OPS
              </p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#90A955] font-semibold mt-0.5">
                Kitchen & Admin Console
              </p>
            </div>
          </Link>

          {/* Role Toggle Pill */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#0D1B0E] border border-[#90A955]/20">
            <button
              type="button"
              onClick={() => setStaffRole("kitchen")}
              className={`h-9 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                staffRole === "kitchen"
                  ? "bg-[#90A955] text-[#0D1B0E]"
                  : "text-[#9CB092] hover:text-white"
              }`}
            >
              Kitchen Staff
            </button>
            <button
              type="button"
              onClick={() => setStaffRole("admin")}
              className={`h-9 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                staffRole === "admin"
                  ? "bg-[#E9F4A3] text-[#132613]"
                  : "text-[#9CB092] hover:text-white"
              }`}
            >
              Canteen Admin
            </button>
          </div>

          {/* Navigation */}
          <nav className="space-y-1.5">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (pathname === "/" && item.href === "/dashboard");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-full text-sm font-semibold transition-all ${
                    isActive
                      ? "bg-[#F4F7EF] text-[#132613] shadow-md"
                      : "text-[#B5C6AC] hover:bg-[#192F1A] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        isActive
                          ? "bg-[#90A955] text-[#0D1B0E]"
                          : "bg-[#1B311C] text-[#90A955]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    {item.label}
                  </span>
                  {item.href === "/tokens" && pendingTokensCount > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? "bg-[#132613] text-[#E9F4A3]"
                          : "bg-[#233F21] text-[#E9F4A3]"
                      }`}
                    >
                      {pendingTokensCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Staff Footer */}
        <div className="rounded-3xl bg-[#162A17] border border-[#90A955]/20 p-3.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{activeName}</p>
            <p className="text-[11px] text-[#90A955] capitalize">
              {activeRole} {authUser ? "• Signed In" : "• Preview"}
            </p>
          </div>
          {authUser ? (
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="w-9 h-9 rounded-full bg-[#233F21] hover:bg-[#E87A64]/20 text-[#9CB092] hover:text-[#E87A64] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <Link
              href="/login"
              title="Sign in"
              className="w-9 h-9 rounded-full bg-[#90A955] text-[#0D1B0E] flex items-center justify-center transition-colors shrink-0"
            >
              <LogIn className="w-4 h-4" />
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen">
        {/* Top Bar (Desktop & Mobile) */}
        <header className="sticky top-0 z-20 bg-[#0D1B0E]/90 backdrop-blur-md border-b border-[#90A955]/15 px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="lg:hidden w-10 h-10 rounded-2xl bg-[#90A955] text-[#0D1B0E] flex items-center justify-center">
                <Leaf className="w-5 h-5 stroke-[2.3]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#90A955]">
                    <span className="w-2 h-2 rounded-full bg-[#90A955] animate-pulse" />
                    {activeMenu
                      ? `Live ${activeMenu.mealType} Service • ${activeMenu.date}`
                      : "Live Kitchen Service"}
                  </span>
                  {activeMenu && (
                    <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-[#E9F4A3] text-[#132613] text-[10px] font-bold">
                      Cutoff {activeMenu.closeTime}
                    </span>
                  )}
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                  {activeMenu ? activeMenu.title : "Kitchen & Waste Operations"}
                </h1>
              </div>
            </div>

            {/* Quick Action Pills (Desktop + Compact Mobile) */}
            <div className="flex items-center gap-2">
              <Link
                href="/tokens"
                className="h-10 px-4 rounded-full bg-[#192F1A] border border-[#90A955]/25 text-xs font-bold text-[#E9F4A3] hover:bg-[#233F21] inline-flex items-center gap-1.5"
              >
                <QrCode className="w-3.5 h-3.5 text-[#90A955]" />
                <span>Verify Token</span>
              </Link>
              <Link
                href="/counter-orders"
                className="h-10 px-4 rounded-full bg-white text-[#132613] text-xs font-bold hover:bg-[#E9F4A3] inline-flex items-center gap-1.5 shadow"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Counter Order</span>
                <span className="sm:hidden">POS</span>
              </Link>
            </div>
          </div>

          {/* Mobile Secondary Links Strip for Analytics & Menus */}
          <div className="lg:hidden flex items-center gap-2 mt-2.5 overflow-x-auto no-scrollbar">
            {visibleNav.map((item) => {
              const isActive =
                pathname === item.href ||
                (pathname === "/" && item.href === "/dashboard");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
                    isActive
                      ? "bg-[#90A955] text-[#0D1B0E]"
                      : "bg-[#162A17] text-[#9CB092]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Floating Bottom Pill Bar (mirrors Student Design System on small viewports) */}
      <nav
        aria-label="Kitchen Mobile Navigation"
        className="lg:hidden fixed bottom-4 inset-x-0 z-30 flex justify-center px-4 pointer-events-none"
      >
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-[#162717]/95 backdrop-blur-xl border border-[#90A955]/25 p-1.5 shadow-2xl shadow-black/70">
          {MOBILE_PILL_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (pathname === "/" && item.href === "/dashboard");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-2 rounded-full transition-all ${
                  isActive
                    ? "text-[#132613] pl-1.5 pr-3.5 py-1.5 font-bold"
                    : "w-10 h-10 justify-center bg-[#1F3521] text-[#D7E3CF]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="ktnMobileNavActivePill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-white shadow-md"
                  />
                )}
                <span
                  className={`relative z-10 flex items-center justify-center rounded-full ${
                    isActive
                      ? "w-7 h-7 bg-[#90A955] text-[#0D1B0E]"
                      : "w-4 h-4"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                {isActive && (
                  <span className="relative z-10 text-xs">{item.label}</span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
