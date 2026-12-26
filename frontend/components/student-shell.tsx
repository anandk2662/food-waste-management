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
            <div className="w-11 h-11 rounded-2xl bg-[#F97316] text-[#09090B] flex items-center justify-center">
              <Flame className="w-6 h-6 stroke-[2.4]" />
            </div>
            <div>
              <p className="font-display text-2xl font-bold tracking-tight leading-none text-ink">
                SAFFRON
              </p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#F59E0B] font-semibold mt-0.5">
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
                      ? "bg-[#F97316] text-[#09090B]"
                      : "text-muted-ink hover:bg-hover hover:text-ink"
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      isActive
                        ? "bg-[#09090B] text-white"
                        : "bg-elevated text-[#F97316]"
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
              className="block rounded-3xl bg-card border border-line p-4 hover:border-[#F97316] transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
                  <span className="w-2 h-2 rounded-full bg-[#F97316]" />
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
              <p className="text-xs font-mono text-[#F59E0B] mt-1 font-semibold">
                {activeReadyBooking.tokenCode}
              </p>
            </Link>
          )}
        </div>

        <div className="rounded-3xl bg-card border border-line p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#F97316] text-[#09090B] font-display font-bold text-base flex items-center justify-center shrink-0">
            {user.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-ink truncate">{user.name}</p>
            <p className="text-[11px] text-[#F59E0B] capitalize font-medium truncate">
              {user.role} • {user.institutionalId}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-h-screen">
        {!hideHeader && (
          <header className="sticky top-0 z-20 bg-shell px-4 sm:px-6 lg:px-8 pt-4 pb-3 border-b border-line">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Link
                  href="/profile"
                  className="w-11 h-11 rounded-full bg-[#F97316] text-[#09090B] font-display font-bold text-lg flex items-center justify-center shrink-0"
                >
                  {user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
                </Link>
                <div className="min-w-0">
                  <p className="text-xs text-muted-ink font-medium flex items-center gap-1.5">
                    <span>Campus Dining</span>
                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-elevated text-[#F59E0B] text-[10px] font-bold uppercase tracking-wider border border-line">
                      <Sparkles className="w-2.5 h-2.5" />
                      {user.role}
                    </span>
                  </p>
                  <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink leading-tight truncate">
                    {user.name}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <ThemeToggle />

                {activeReadyBooking && (
                  <Link
                    href="/pickup"
                    className="hidden sm:inline-flex items-center gap-2 rounded-full bg-elevated border border-line px-3.5 py-2 text-xs font-semibold text-ink hover:bg-hover transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#F97316]" />
                    <span>{activeReadyBooking.tokenCode}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  aria-label="Open meal cart"
                  className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-elevated border border-line flex items-center justify-center text-ink hover:bg-hover transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#F97316] text-[#09090B] text-[10px] font-black flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  aria-label="Open notifications"
                  className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-elevated border border-line flex items-center justify-center text-ink hover:bg-hover transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#F97316]" />
                  )}
                </button>
              </div>
            </div>
          </header>
        )}

        <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-36 md:pb-12">
          {children}
        </main>
      </div>

      {/* Floating Cart Quick Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:right-8 z-30 flex justify-center md:justify-end pointer-events-none">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="pointer-events-auto flex items-center gap-3 rounded-full bg-[#F97316] text-[#09090B] pl-4 pr-5 py-2.5 border border-line hover:bg-[#FB923C] transition-colors cursor-pointer"
          >
            <span className="w-7 h-7 rounded-full bg-[#09090B] text-white flex items-center justify-center text-xs font-black">
              {cartCount}
            </span>
            <span className="text-xs font-bold">
              {cartCount} meal{cartCount > 1 ? "s" : ""} in cart • ₹{cartTotal}
            </span>
            <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#09090B]/15">
              Checkout →
            </span>
          </button>
        </div>
      )}

      {/* Floating Bottom Pill Navigation (Mobile Only) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-4 inset-x-0 z-30 flex justify-center px-4 pointer-events-none"
      >
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-card border border-line p-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-2 rounded-full transition-colors ${
                  isActive
                    ? "text-[#09090B] pl-1.5 pr-4 py-1.5 font-bold"
                    : "w-11 h-11 justify-center bg-elevated text-muted-ink hover:text-ink"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobileNavActivePill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#F97316]"
                  />
                )}
                <span
                  className={`relative z-10 flex items-center justify-center rounded-full ${
                    isActive ? "w-8 h-8 bg-[#09090B] text-white" : "w-5 h-5"
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[2.2]" />
                </span>
                {isActive && (
                  <span className="relative z-10 text-xs">{item.label}</span>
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
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F97316] hover:underline cursor-pointer"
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
                      : "bg-elevated border-[#F97316]/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-bold text-ink">
                      {notif.title}
                    </span>
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-[#F97316] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-muted-ink leading-relaxed">
                    {notif.message}
                  </p>
                  <p className="text-[10px] text-[#F59E0B] font-semibold mt-2">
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
