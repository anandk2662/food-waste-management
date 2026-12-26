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
  const { user, notifications, markAllNotificationsRead, bookings, cart, setCartOpen } =
    useStudentStore();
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
    (b) => b.status === "ready" || b.status === "preparing" || b.status === "ordered"
  );

  return (
    <div className="min-h-screen bg-[#0F0D0B] text-[#FAF6F0] flex flex-col md:flex-row relative">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-36 left-1/4 w-[380px] h-[380px] rounded-full bg-[#F97316]/10 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[320px] h-[320px] rounded-full bg-[#F59E0B]/8 blur-[110px]" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 bg-[#161310] border-r border-[#FAF6F0]/10 px-5 py-6 justify-between z-30">
        <div className="space-y-8">
          {/* Brand */}
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F97316] to-[#F59E0B] text-[#0F0D0B] flex items-center justify-center shadow-lg shadow-[#F97316]/25 group-hover:scale-105 transition-transform">
              <Flame className="w-6 h-6 stroke-[2.4]" />
            </div>
            <div>
              <p className="font-display text-2xl font-bold tracking-tight leading-none text-[#FAF6F0]">
                SAFFRON
              </p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#F59E0B] font-semibold mt-0.5">
                Campus Table
              </p>
            </div>
          </Link>

          {/* Nav Links */}
          <nav className="space-y-1.5">
            {[
              { href: "/dashboard", label: "Home", icon: Home },
              { href: "/menu", label: "Today's Menu", icon: UtensilsCrossed },
              { href: "/pickup", label: "Digital Token & QR", icon: QrCode },
              { href: "/bookings", label: "My Orders", icon: CalendarCheck2 },
              { href: "/feedback", label: "Meal Feedback", icon: MessageSquareHeart },
              { href: "/profile", label: "Profile & Impact", icon: User },
            ].map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3.5 px-4 py-3 rounded-full text-sm font-semibold transition-all ${
                    isActive
                      ? "bg-[#FAF6F0] text-[#0F0D0B] shadow-md"
                      : "text-[#B8AFA6] hover:bg-[#29221B] hover:text-[#FAF6F0]"
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      isActive
                        ? "bg-[#F97316] text-[#0F0D0B]"
                        : "bg-[#221D18] text-[#F59E0B]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Active Token Mini Card */}
          {activeReadyBooking && (
            <Link
              href="/pickup"
              className="block rounded-3xl bg-[#1C1814] border border-[#F97316]/30 p-4 hover:border-[#F59E0B]/60 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FDE68A]">
                  <span className="w-2 h-2 rounded-full bg-[#F97316] animate-pulse" />
                  {activeReadyBooking.status === "ready"
                    ? "Ready for Pickup"
                    : "Active Token"}
                </span>
                <span className="text-[11px] font-mono text-[#B8AFA6]">
                  {activeReadyBooking.counter}
                </span>
              </div>
              <p className="font-display text-lg font-bold text-[#FAF6F0] leading-tight">
                {activeReadyBooking.itemName}
              </p>
              <p className="text-xs font-mono text-[#F97316] mt-1 font-semibold">
                {activeReadyBooking.tokenCode}
              </p>
            </Link>
          )}
        </div>

        {/* User Footer Card */}
        <div className="rounded-3xl bg-[#1C1814] border border-[#FAF6F0]/10 p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#FDE68A] to-[#F59E0B] text-[#0F0D0B] font-display font-bold text-base flex items-center justify-center shrink-0">
            {user.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#FAF6F0] truncate">
              {user.name}
            </p>
            <p className="text-[11px] text-[#F59E0B] capitalize font-medium truncate">
              {user.role} • {user.institutionalId}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-h-screen">
        {!hideHeader && (
          <header className="sticky top-0 z-20 bg-[#0F0D0B]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 pt-4 pb-3 border-b border-[#FAF6F0]/8">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
              {/* Avatar & Greeting */}
              <div className="flex items-center gap-3">
                <Link
                  href="/profile"
                  className="w-11 h-11 rounded-full bg-gradient-to-br from-[#FDE68A] to-[#F97316] text-[#0F0D0B] font-display font-bold text-lg flex items-center justify-center ring-2 ring-[#F97316]/35 shrink-0"
                >
                  {user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
                </Link>
                <div>
                  <p className="text-xs text-[#B8AFA6] font-medium flex items-center gap-1.5">
                    <span>Campus Dining</span>
                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1C1814] text-[#F59E0B] text-[10px] font-bold uppercase tracking-wider border border-[#F59E0B]/20">
                      <Sparkles className="w-2.5 h-2.5" />
                      {user.role}
                    </span>
                  </p>
                  <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#FAF6F0] leading-tight">
                    {user.name}
                  </h1>
                </div>
              </div>

              {/* Right Actions */}
              <div className="flex items-center gap-2.5">
                {activeReadyBooking && (
                  <Link
                    href="/pickup"
                    className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#1C1814] border border-[#F97316]/30 px-3.5 py-2 text-xs font-semibold text-[#FDE68A] hover:bg-[#29221B] transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#F97316]" />
                    <span>{activeReadyBooking.tokenCode}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  aria-label="Open meal cart"
                  className="relative w-11 h-11 rounded-full bg-[#1C1814] border border-[#FAF6F0]/12 flex items-center justify-center text-[#FAF6F0] hover:bg-[#29221B] transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#F97316] text-[#0F0D0B] text-[10px] font-black flex items-center justify-center shadow">
                      {cartCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  aria-label="Open notifications"
                  className="relative w-11 h-11 rounded-full bg-[#1C1814] border border-[#FAF6F0]/12 flex items-center justify-center text-[#FAF6F0] hover:bg-[#29221B] transition-colors cursor-pointer"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#F97316] ring-2 ring-[#1C1814]" />
                  )}
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Page Content */}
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
            className="pointer-events-auto flex items-center gap-3 rounded-full bg-gradient-to-r from-[#F97316] to-[#F59E0B] text-[#0F0D0B] pl-4 pr-5 py-2.5 shadow-2xl shadow-black/60 border border-[#FDE68A]/40 hover:scale-[1.02] active:scale-[0.98] transition-transform cursor-pointer"
          >
            <span className="w-7 h-7 rounded-full bg-[#0F0D0B] text-[#FDE68A] flex items-center justify-center text-xs font-black">
              {cartCount}
            </span>
            <span className="text-xs font-bold">
              {cartCount} meal{cartCount > 1 ? "s" : ""} in cart • ₹{cartTotal}
            </span>
            <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#0F0D0B]/15">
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
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-[#1C1814]/95 backdrop-blur-xl border border-[#FAF6F0]/12 p-1.5 shadow-2xl shadow-black/75">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-2 rounded-full transition-all duration-200 ${
                  isActive
                    ? "text-[#0F0D0B] pl-1.5 pr-4 py-1.5 font-bold"
                    : "w-11 h-11 justify-center bg-[#29221B] text-[#B8AFA6] hover:text-[#FAF6F0]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobileNavActivePill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#FAF6F0] shadow-md"
                  />
                )}
                <span
                  className={`relative z-10 flex items-center justify-center rounded-full ${
                    isActive
                      ? "w-8 h-8 bg-[#F97316] text-[#0F0D0B]"
                      : "w-5 h-5"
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
        <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#161310] border-l border-[#FAF6F0]/10 h-full flex flex-col p-5 animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-[#FAF6F0]/10">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#FAF6F0]">
                  Notifications &amp; Reminders
                </h2>
                <p className="text-xs text-[#B8AFA6]">
                  Pickup alerts, cutoff reminders, and waste updates
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="w-9 h-9 rounded-full bg-[#29221B] flex items-center justify-center text-[#FAF6F0] hover:bg-[#3A3026] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex justify-end py-3">
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B] hover:text-[#FDE68A] cursor-pointer"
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
                      ? "bg-[#1C1814]/60 border-[#FAF6F0]/8"
                      : "bg-[#29221B] border-[#F97316]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-bold text-[#FAF6F0]">
                      {notif.title}
                    </span>
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-[#F97316] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#D6CFC7] leading-relaxed">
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
