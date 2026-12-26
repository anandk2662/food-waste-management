"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  Bell,
  CalendarCheck2,
  Home,
  Leaf,
  MessageSquareHeart,
  QrCode,
  ShoppingCart,
  Sparkles,
  User,
  UtensilsCrossed,
  X,
  CheckCheck,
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
    <div className="min-h-screen bg-[#0D1B0E] text-[#F4F7EF] flex flex-col md:flex-row relative">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-32 left-1/4 w-[360px] h-[360px] rounded-full bg-[#90A955]/10 blur-[110px]" />
        <div className="absolute bottom-0 right-1/4 w-[300px] h-[300px] rounded-full bg-[#E9F4A3]/7 blur-[100px]" />
      </div>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 bg-[#112212] border-r border-[#90A955]/15 px-5 py-6 justify-between z-30">
        <div className="space-y-8">
          {/* Brand */}
          <Link href="/dashboard" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-2xl bg-[#90A955] text-[#0D1B0E] flex items-center justify-center shadow-lg shadow-[#90A955]/20 group-hover:scale-105 transition-transform">
              <Leaf className="w-6 h-6 stroke-[2.4]" />
            </div>
            <div>
              <p className="font-display text-2xl font-bold tracking-tight leading-none text-[#F4F7EF]">
                VERDANT
              </p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#90A955] font-semibold mt-0.5">
                Campus Canteen
              </p>
            </div>
          </Link>

          {/* Nav Links */}
          <nav className="space-y-1.5">
            {[
              { href: "/dashboard", label: "Home", icon: Home },
              { href: "/menu", label: "Today's Menu", icon: UtensilsCrossed },
              { href: "/pickup", label: "Digital Token & QR", icon: QrCode },
              { href: "/bookings", label: "My Bookings", icon: CalendarCheck2 },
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
                      ? "bg-[#F4F7EF] text-[#132613] shadow-md"
                      : "text-[#B5C6AC] hover:bg-[#192F1A] hover:text-[#F4F7EF]"
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                      isActive
                        ? "bg-[#90A955] text-[#0D1B0E]"
                        : "bg-[#1B311C] text-[#90A955]"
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
              className="block rounded-3xl bg-[#192F1A] border border-[#90A955]/25 p-4 hover:border-[#90A955]/60 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E9F4A3]">
                  <span className="w-2 h-2 rounded-full bg-[#90A955] animate-pulse" />
                  {activeReadyBooking.status === "ready"
                    ? "Ready for Pickup"
                    : "Active Token"}
                </span>
                <span className="text-[11px] font-mono text-[#9CB092]">
                  {activeReadyBooking.counter}
                </span>
              </div>
              <p className="font-display text-lg font-bold text-white leading-tight">
                {activeReadyBooking.itemName}
              </p>
              <p className="text-xs font-mono text-[#90A955] mt-1 font-semibold">
                {activeReadyBooking.tokenCode}
              </p>
            </Link>
          )}
        </div>

        {/* User Footer Card */}
        <div className="rounded-3xl bg-[#162A17] border border-[#90A955]/15 p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#E9F4A3] text-[#132613] font-display font-bold text-base flex items-center justify-center shrink-0">
            {user.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#F4F7EF] truncate">
              {user.name}
            </p>
            <p className="text-[11px] text-[#90A955] capitalize font-medium truncate">
              {user.role} • {user.institutionalId}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-h-screen">
        {/* Top Header (Mobile + Desktop) */}
        {!hideHeader && (
          <header className="sticky top-0 z-20 bg-[#0D1B0E]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 pt-4 pb-3 border-b border-[#90A955]/10">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
              {/* Avatar & Greeting */}
              <div className="flex items-center gap-3">
                <Link
                  href="/profile"
                  className="w-11 h-11 rounded-full bg-gradient-to-br from-[#E9F4A3] to-[#90A955] text-[#132613] font-display font-bold text-lg flex items-center justify-center ring-2 ring-[#90A955]/40 shrink-0"
                >
                  {user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
                </Link>
                <div>
                  <p className="text-xs text-[#9CB092] font-medium flex items-center gap-1.5">
                    <span>Good Morning</span>
                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#192F1A] text-[#90A955] text-[10px] font-bold uppercase tracking-wider">
                      <Sparkles className="w-2.5 h-2.5" />
                      {user.role}
                    </span>
                  </p>
                  <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white leading-tight">
                    {user.name}
                  </h1>
                </div>
              </div>

              {/* Right Actions */}
              <div className="flex items-center gap-2.5">
                {activeReadyBooking && (
                  <Link
                    href="/pickup"
                    className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#192F1A] border border-[#90A955]/30 px-3.5 py-2 text-xs font-semibold text-[#E9F4A3] hover:bg-[#233F21] transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#90A955]" />
                    <span>{activeReadyBooking.tokenCode}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  aria-label="Open meal cart"
                  className="relative w-11 h-11 rounded-full bg-[#192F1A] border border-[#90A955]/20 flex items-center justify-center text-[#F4F7EF] hover:bg-[#233F21] transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#E9F4A3] text-[#132613] text-[10px] font-black flex items-center justify-center shadow">
                      {cartCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  aria-label="Open notifications"
                  className="relative w-11 h-11 rounded-full bg-[#192F1A] border border-[#90A955]/20 flex items-center justify-center text-[#F4F7EF] hover:bg-[#233F21] transition-colors cursor-pointer"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#E9F4A3] ring-2 ring-[#192F1A]" />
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

      {/* Floating Cart Quick Bar when items are in Cart */}
      {cartCount > 0 && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:right-8 z-30 flex justify-center md:justify-end pointer-events-none">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="pointer-events-auto flex items-center gap-3 rounded-full bg-[#E9F4A3] text-[#132613] pl-4 pr-5 py-2.5 shadow-2xl shadow-black/60 border border-white/40 hover:scale-[1.02] active:scale-[0.98] transition-transform cursor-pointer"
          >
            <span className="w-7 h-7 rounded-full bg-[#132613] text-[#E9F4A3] flex items-center justify-center text-xs font-black">
              {cartCount}
            </span>
            <span className="text-xs font-bold">
              {cartCount} meal{cartCount > 1 ? "s" : ""} in cart • ₹{cartTotal}
            </span>
            <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#132613]/10">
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
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-[#162717]/95 backdrop-blur-xl border border-[#90A955]/25 p-1.5 shadow-2xl shadow-black/70">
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
                    ? "text-[#132613] pl-1.5 pr-4 py-1.5 font-bold"
                    : "w-11 h-11 justify-center bg-[#1F3521] text-[#D7E3CF] hover:bg-[#2A452C]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobileNavActivePill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-white shadow-md"
                  />
                )}
                <span
                  className={`relative z-10 flex items-center justify-center rounded-full ${
                    isActive
                      ? "w-8 h-8 bg-[#90A955] text-[#0D1B0E]"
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
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#112212] border-l border-[#90A955]/20 h-full flex flex-col p-5 animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-[#90A955]/15">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Notifications & Reminders
                </h2>
                <p className="text-xs text-[#9CB092]">
                  Pickup alerts, cutoff reminders, and waste updates
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="w-9 h-9 rounded-full bg-[#192F1A] flex items-center justify-center text-[#F4F7EF] hover:bg-[#233F21] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex justify-end py-3">
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#90A955] hover:text-[#E9F4A3] cursor-pointer"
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
                      ? "bg-[#162A17]/60 border-[#90A955]/10"
                      : "bg-[#192F1A] border-[#90A955]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-bold text-white">
                      {notif.title}
                    </span>
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-[#E9F4A3] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#C4D3BC] leading-relaxed">
                    {notif.message}
                  </p>
                  <p className="text-[10px] text-[#90A955] font-semibold mt-2">
                    {notif.sentAt}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Meal Detail / Pre-Order Modal & Cart Drawer */}
      <MealDetailModal />
      <CartDrawer />
    </div>
  );
}
