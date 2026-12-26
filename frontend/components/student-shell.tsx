"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  Bell,
  CalendarCheck2,
  CheckCheck,
  Flame,
  Home,
  MessageSquareHeart,
  QrCode,
  ShoppingCart,
  Sparkles,
  User,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { getPortionPrice, useStudentStore } from "@/lib/student-store";
import { MealDetailModal } from "@/components/meal-detail-modal";
import { CartDrawer } from "@/components/cart-drawer";
import { ThemeToggle } from "@/components/theme-toggle";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/pickup", label: "Token", icon: QrCode },
  { href: "/bookings", label: "Orders", icon: CalendarCheck2 },
  { href: "/profile", label: "Profile", icon: User },
];

export function StudentShell({
  children,
  hideHeader = false,
}: {
  children: React.ReactNode;
  hideHeader?: boolean;
}) {
  const pathname = usePathname();
  const {
    user,
    notifications,
    markAllNotificationsRead,
    bookings,
    cart,
    setCartOpen,
  } = useStudentStore();
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const cartCount = cart.reduce((sum, c) => sum + c.quantity, 0);
  const cartTotal = cart.reduce(
    (sum, c) =>
      sum +
      getPortionPrice(c.item.price, c.portion, c.item.surplusDiscountPct) *
        c.quantity,
    0
  );
  const activeReadyBooking = bookings.find(
    (b) =>
      b.status === "ready" || b.status === "preparing" || b.status === "ordered"
  );

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col md:flex-row relative">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 bg-shell border-r border-line px-5 py-6 justify-between z-30">
        <div className="space-y-8">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-cta text-cta-ink flex items-center justify-center">
              <Flame className="w-6 h-6 stroke-[2.4]" />
            </div>
            <div>
              <p className="font-display text-2xl font-bold tracking-tight leading-none text-ink">
                SAFFRON
              </p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-accent font-semibold mt-0.5">
                Campus Table
              </p>
            </div>
          </Link>

          <nav className="space-y-1.5">
            {[
              { href: "/dashboard", label: "Home", icon: Home },
              { href: "/menu", label: "Today's Menu", icon: UtensilsCrossed },
              { href: "/pickup", label: "Digital Token & QR", icon: QrCode },
              { href: "/bookings", label: "My Orders", icon: CalendarCheck2 },
              {
                href: "/feedback",
                label: "Meal Feedback",
                icon: MessageSquareHeart,
              },
              { href: "/profile", label: "Profile & Impact", icon: User },
            ].map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3.5 px-4 py-3 rounded-full text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-cta text-cta-ink"
                      : "text-muted-ink hover:bg-hover hover:text-ink"
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      isActive
                        ? "bg-cta-ink text-cta"
                        : "bg-elevated text-accent"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {activeReadyBooking && (
            <Link
              href="/pickup"
              className="block rounded-3xl bg-card border border-line p-4 hover:border-accent transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">
                  <span className="w-2 h-2 rounded-full bg-accent" />
                  {activeReadyBooking.status === "ready"
                    ? "Ready for Pickup"
                    : "Active Token"}
                </span>
                <span className="text-[11px] font-mono text-muted-ink">
                  {activeReadyBooking.counter}
                </span>
              </div>
              <p className="font-display text-lg font-bold text-ink leading-tight">
                {activeReadyBooking.itemName}
              </p>
              <p className="text-xs font-mono text-accent mt-1 font-semibold">
                {activeReadyBooking.tokenCode}
              </p>
            </Link>
          )}
        </div>

        <div className="rounded-3xl bg-card border border-line p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-cta text-cta-ink font-display font-bold text-base flex items-center justify-center shrink-0">
            {user.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-ink truncate">{user.name}</p>
            <p className="text-[11px] text-accent capitalize font-medium truncate">
              {user.role} • {user.institutionalId}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-h-screen">
        {!hideHeader && (
          <header className="sticky top-0 z-20 bg-shell px-3 sm:px-6 lg:px-8 pt-3 pb-2.5 sm:pt-4 sm:pb-3 border-b border-line">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <Link
                  href="/profile"
                  className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-cta text-cta-ink font-display font-bold text-sm sm:text-lg flex items-center justify-center shrink-0"
                >
                  {user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
                </Link>
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs text-muted-ink font-medium flex items-center gap-1.5">
                    <span className="truncate">Campus Dining</span>
                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-elevated text-accent text-[10px] font-bold uppercase tracking-wider border border-line">
                      <Sparkles className="w-2.5 h-2.5" />
                      {user.role}
                    </span>
                  </p>
                  <h1 className="font-display text-base sm:text-2xl font-bold tracking-tight text-ink leading-tight truncate">
                    {user.name}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <ThemeToggle className="h-9 sm:h-10 px-2.5 sm:px-3" />

                {activeReadyBooking && (
                  <Link
                    href="/pickup"
                    className="hidden sm:inline-flex items-center gap-2 rounded-full bg-elevated border border-line px-3.5 py-2 text-xs font-semibold text-ink hover:bg-hover transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5 text-accent" />
                    <span>{activeReadyBooking.tokenCode}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  aria-label="Open meal cart"
                  className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-elevated border border-line flex items-center justify-center text-ink hover:bg-hover transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] sm:min-w-[20px] h-[18px] sm:h-5 px-1 rounded-full bg-cta text-cta-ink text-[10px] font-black flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  aria-label="Open notifications"
                  className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-elevated border border-line flex items-center justify-center text-ink hover:bg-hover transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 w-2 h-2 rounded-full bg-accent" />
                  )}
                </button>
              </div>
            </div>
          </header>
        )}

        <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 pt-3.5 sm:pt-4 pb-36 md:pb-12">
          {children}
        </main>
      </div>

      {/* Floating Cart Quick Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-[72px] md:bottom-6 right-3 left-3 md:left-auto md:right-8 z-30 flex justify-center md:justify-end pointer-events-none">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 rounded-full bg-cta text-cta-ink pl-3 pr-4 sm:pl-4 sm:pr-5 py-2 sm:py-2.5 border border-line hover:opacity-90 transition-colors cursor-pointer max-w-full"
          >
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-cta-ink text-cta flex items-center justify-center text-xs font-black shrink-0">
              {cartCount}
            </span>
            <span className="text-xs font-bold truncate">
              {cartCount} meal{cartCount > 1 ? "s" : ""} • ₹{cartTotal}
            </span>
            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-cta-ink/15 shrink-0">
              Checkout →
            </span>
          </button>
        </div>
      )}

      {/* Floating Bottom Pill Navigation (Mobile Only) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-3 inset-x-0 z-30 flex justify-center px-2.5 pointer-events-none"
      >
        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-card border border-line p-1 max-w-full">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-1.5 rounded-full transition-colors shrink-0 ${
                  isActive
                    ? "text-cta-ink pl-1 pr-3 py-1 font-bold"
                    : "w-10 h-10 justify-center bg-elevated text-muted-ink hover:text-ink"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobileNavActivePill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-cta"
                  />
                )}
                <span
                  className={`relative z-10 flex items-center justify-center rounded-full ${
                    isActive ? "w-7 h-7 bg-cta-ink text-cta" : "w-5 h-5"
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[2.2]" />
                </span>
                {isActive && (
                  <span className="relative z-10 text-[11px] whitespace-nowrap">{item.label}</span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Notifications Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75">
          <div className="w-full max-w-md bg-shell border-l border-line h-full flex flex-col p-5 animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-line">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">
                  Notifications &amp; Reminders
                </h2>
                <p className="text-xs text-muted-ink">
                  Pickup alerts, cutoff reminders, and waste updates
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="w-9 h-9 rounded-full bg-elevated border border-line flex items-center justify-center text-ink hover:bg-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex justify-end py-3">
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`rounded-2xl p-4 border transition-colors ${
                    notif.read
                      ? "bg-card border-line"
                      : "bg-elevated border-accent/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-bold text-ink">
                      {notif.title}
                    </span>
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-muted-ink leading-relaxed">
                    {notif.message}
                  </p>
                  <p className="text-[10px] text-accent font-semibold mt-2">
                    {notif.sentAt}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <MealDetailModal />
      <CartDrawer />
    </div>
  );
}
