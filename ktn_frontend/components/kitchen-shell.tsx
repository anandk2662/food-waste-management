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
  Tv,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { motion } from "motion/react";
import { useKitchenStore } from "@/lib/kitchen-store";
import { useKitchenAuth } from "@/lib/auth/auth-context";
import { AuroraBackdrop } from "@/components/motion-primitives";
import { ThemeToggle } from "@/components/theme-toggle";

const NAV_GROUPS = [
  {
    label: "Live Service",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard, adminOnly: false },
      { href: "/tokens", label: "Pickup Queue", icon: QrCode, adminOnly: false },
      { href: "/counter-orders", label: "Counter POS", icon: ShoppingCart, adminOnly: false },
      { href: "/display", label: "Pickup TV Board", icon: Tv, adminOnly: false },
    ],
  },
  {
    label: "Kitchen Planning",
    items: [
      { href: "/production", label: "Prep Targets", icon: ClipboardList, adminOnly: false },
      { href: "/menus", label: "Menus & Slots", icon: UtensilsCrossed, adminOnly: false },
      { href: "/waste", label: "Waste & Surplus", icon: Recycle, adminOnly: false },
    ],
  },
  {
    label: "Management",
    items: [
      { href: "/analytics", label: "Analytics", icon: BarChart3, adminOnly: false },
      { href: "/users", label: "Users & Staff", icon: Users, adminOnly: true },
    ],
  },
];

const MOBILE_NAV = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/tokens", label: "Queue", icon: QrCode },
  { href: "/counter-orders", label: "POS", icon: ShoppingCart },
  { href: "/production", label: "Prep", icon: ClipboardList },
  { href: "/menus", label: "Menus", icon: UtensilsCrossed },
  { href: "/waste", label: "Waste", icon: Recycle },
];

export function KitchenShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user: authUser, logout } = useKitchenAuth();
  const { staffRole, staffName, tokens, menus } = useKitchenStore();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  const activeRole = authUser?.role ?? staffRole;
  const displayName = authUser?.name ?? staffName;
  const isAdmin = activeRole === "admin" || authUser?.role === "admin";
  const pendingTokens = tokens.filter((t) => t.status !== "collected").length;
  const activeMenu = menus.find((m) => m.status === "open") ?? menus[0] ?? null;

  return (
    <AuroraBackdrop className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-shell border-r border-line p-4 justify-between z-30">
        <div className="space-y-6">
          {/* Brand */}
          <Link href="/dashboard" className="flex items-center gap-2.5 px-2 pt-1">
            <div className="w-9 h-9 rounded-xl bg-cta text-cta-ink flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display text-xl font-bold tracking-tight text-ink leading-none">
                SAFFRON
              </p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-accent font-semibold mt-0.5">
                Kitchen Ops
              </p>
            </div>
          </Link>

          {/* Grouped Navigation */}
          <nav className="space-y-5">
            {NAV_GROUPS.map((group) => {
              const items = group.items.filter((item) => !item.adminOnly || isAdmin);
              if (items.length === 0) return null;
              return (
                <div key={group.label} className="space-y-1">
                  <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-subtle-ink mb-1.5">
                    {group.label}
                  </p>
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                          active
                            ? "bg-cta text-cta-ink font-semibold"
                            : "text-muted-ink hover:bg-hover hover:text-ink"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 shrink-0" />
                          {item.label}
                        </span>
                        {item.href === "/tokens" && pendingTokens > 0 && (
                          <span
                            className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold inline-flex items-center justify-center ${
                              active
                                ? "bg-cta-ink text-cta"
                                : "bg-accent text-accent-ink"
                            }`}
                          >
                            {pendingTokens}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Account Footer */}
        <div className="rounded-2xl bg-card border border-line p-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-elevated border border-line flex items-center justify-center text-accent shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink truncate">{displayName}</p>
              <p className="text-[10px] uppercase tracking-wider text-accent font-semibold">
                {activeRole}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            title="Sign Out"
            aria-label="Sign Out"
            className="w-8 h-8 rounded-lg bg-elevated text-[#F43F5E] hover:bg-[#F43F5E]/15 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-24 lg:pb-8 relative z-10">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-shell border-b border-line px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="lg:hidden w-8 h-8 rounded-lg bg-cta text-cta-ink flex items-center justify-center shrink-0">
              <ChefHat className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-lg font-bold text-ink leading-none truncate">
                {activeMenu ? activeMenu.title : "Kitchen Operations"}
              </h1>
              <p className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-ink mt-1">
                <Clock className="w-3 h-3 text-accent" />
                {activeMenu
                  ? `${activeMenu.date} • ${activeMenu.openTime} – ${activeMenu.closeTime}`
                  : "No active menu window"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeToggle className="h-8 sm:h-9 px-2.5 sm:px-3" />
            <Link
              href="/tokens"
              className="h-8 sm:h-9 rounded-full bg-cta text-cta-ink px-3 sm:px-4 text-[11px] sm:text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Scan QR</span>
              <span className="sm:hidden">QR</span>
              {pendingTokens > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-cta-ink/15 text-[10px]">
                  {pendingTokens}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Sign Out"
              aria-label="Sign Out"
              className="lg:hidden w-8 h-8 rounded-full bg-elevated border border-line text-[#F43F5E] flex items-center justify-center cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6"
        >
          {children}
        </motion.main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-2.5 inset-x-2.5 z-40 rounded-full bg-card border border-line px-1.5 py-1.5 flex items-center justify-between gap-0.5 overflow-x-auto no-scrollbar">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1.5 rounded-full transition-colors shrink-0 ${
                active
                  ? "bg-cta text-cta-ink px-3 py-1.5 font-bold"
                  : "text-muted-ink px-2.5 py-1.5"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  active ? "bg-cta-ink text-cta" : ""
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
