"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  Coffee,
  Flame,
  QrCode,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Utensils,
} from "lucide-react";
import { StudentShell } from "@/components/student-shell";
import { DishArtwork } from "@/components/dish-artwork";
import { useStudentStore } from "@/lib/student-store";

const CATEGORIES = [
  {
    id: "all",
    label: "All Meals",
    icon: Utensils,
    badgeBg: "bg-[#90A955] text-[#0D1B0E]",
  },
  {
    id: "lunch",
    label: "Lunch Bowls",
    icon: Flame,
    badgeBg: "bg-[#E9F4A3] text-[#132613]",
  },
  {
    id: "snacks",
    label: "Hot & Cold Brews",
    icon: Coffee,
    badgeBg: "bg-[#CFE1CE] text-[#132613]",
  },
  {
    id: "dinner",
    label: "Dinner",
    icon: Sun,
    badgeBg: "bg-[#EADFC8] text-[#132613]",
  },
  {
    id: "breakfast",
    label: "Breakfast",
    icon: Sparkles,
    badgeBg: "bg-[#E7C8BA] text-[#132613]",
  },
];

export default function StudentDashboardPage() {
  const { menus, menuItems, bookings, setSelectedItem, isLiveBackend } =
    useStudentStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [smartPickOnly, setSmartPickOnly] = useState(false);

  const activeBooking = bookings.find(
    (b) =>
      b.status === "ready" || b.status === "preparing" || b.status === "ordered"
  );
  const lunchMenu =
    menus.find((m) => m.dateLabel === "Today" && m.mealType === "lunch") ??
    menus.find((m) => m.dateLabel === "Today" && m.status !== "closed") ??
    menus.find((m) => m.mealType === "lunch") ??
    menus[0];

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCat =
        activeCategory === "all" || item.mealPeriod === activeCategory;
      const matchesSearch =
        searchQuery.trim() === "" ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSmart = !smartPickOnly || item.wasteSavedPct >= 92;
      return matchesCat && matchesSearch && matchesSmart;
    });
  }, [menuItems, activeCategory, searchQuery, smartPickOnly]);

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* Search Bar + Smart Pick Pill */}
        <div className="flex items-center gap-2 rounded-full bg-[#162A17] border border-[#90A955]/20 p-1.5 pl-4">
          <Search className="w-4 h-4 text-[#9CB092] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search thali, wraps, coffee..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-[#7E9275] focus:outline-none min-w-0"
          />
          <button
            type="button"
            onClick={() => setSmartPickOnly((prev) => !prev)}
            className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              smartPickOnly
                ? "bg-[#E9F4A3] text-[#132613] shadow"
                : "bg-[#90A955] text-[#0D1B0E] hover:bg-[#A6C068]"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{smartPickOnly ? "Low-Waste On" : "Smart Pick"}</span>
          </button>
        </div>

        {/* Active Digital Token Strip */}
        {activeBooking && (
          <Link
            href="/pickup"
            className="block rounded-3xl bg-[#192F1A] border border-[#90A955]/35 p-4 hover:border-[#E9F4A3]/60 transition-all"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#90A955] text-[#0D1B0E] flex items-center justify-center shrink-0">
                  <QrCode className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E9F4A3] text-[#132613]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#132613] animate-pulse" />
                      {activeBooking.status}
                    </span>
                    <span className="text-xs font-mono text-[#90A955] font-semibold">
                      {activeBooking.tokenCode}
                    </span>
                  </div>
                  <p className="font-display text-lg font-bold text-white leading-tight mt-0.5">
                    {activeBooking.itemName} ({activeBooking.portion})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <div className="text-right">
                  <p className="text-white font-semibold">
                    {activeBooking.pickupSlotLabel}
                  </p>
                  <p className="text-[#9CB092]">
                    {activeBooking.counter} • Est.{" "}
                    {activeBooking.estWaitMins ?? 2}m wait
                  </p>
                </div>
                <span className="px-3.5 py-2 rounded-full bg-white text-[#132613] font-bold text-xs">
                  Show QR
                </span>
              </div>
            </div>
          </Link>
        )}

        {/* Special Offers / Pre-order Window Banner */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                Special Offers
              </h2>
              {isLiveBackend && (
                <span className="px-2 py-0.5 rounded-full bg-[#90A955]/20 text-[#90A955] text-[10px] font-bold uppercase">
                  Live API
                </span>
              )}
            </div>
            {lunchMenu && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E9F4A3]">
                <Clock className="w-3.5 h-3.5 text-[#90A955]" />
                {lunchMenu.cutoffRemaining}
              </span>
            )}
          </div>

          <div className="relative rounded-[1.75rem] bg-gradient-to-br from-[#E9F4A3] via-[#D9EA84] to-[#B7CE63] text-[#132613] p-5 sm:p-7 overflow-hidden shadow-xl">
            <div className="relative z-10 max-w-[65%] sm:max-w-md space-y-3">
              <span className="inline-block rounded-full bg-[#132613]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#132613]">
                {lunchMenu?.title ?? "Midday Harvest"} • Pre-Order Bonus
              </span>
              <h3 className="font-display text-2xl sm:text-4xl font-bold leading-[1.02] tracking-tight text-[#132613]">
                Pre-order before cutoff &amp; save 20% on campus bowls
              </h3>
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                {menuItems[0] && (
                  <button
                    type="button"
                    onClick={() => setSelectedItem(menuItems[0])}
                    className="rounded-full bg-white text-[#132613] px-5 py-2.5 text-xs sm:text-sm font-bold shadow-md hover:bg-[#132613] hover:text-[#E9F4A3] transition-colors cursor-pointer"
                  >
                    Pre-Order Now
                  </button>
                )}
                <Link
                  href="/menu"
                  className="rounded-full bg-[#132613]/10 text-[#132613] px-4 py-2.5 text-xs font-bold hover:bg-[#132613]/20 transition-colors"
                >
                  View Slots
                </Link>
              </div>
            </div>

            <div className="absolute -right-4 sm:right-6 bottom-0 sm:top-1/2 sm:-translate-y-1/2 pointer-events-none">
              <DishArtwork
                artwork={menuItems[0]?.artwork ?? "thali"}
                imageUrl={lunchMenu?.imageUrl || menuItems[0]?.imageUrl}
                alt={lunchMenu?.title ?? "Featured campus meal"}
                className="w-36 h-36 sm:w-48 sm:h-48 drop-shadow-xl"
              />
            </div>
          </div>
        </section>

        {/* Horizontal Category Filter Pills */}
        <section>
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`shrink-0 flex items-center gap-2.5 rounded-full p-1.5 pr-4 border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#233F21] border-[#90A955] text-white shadow-md"
                      : "bg-[#162A17] border-[#90A955]/15 text-[#B5C6AC] hover:text-white"
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${cat.badgeBg}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-semibold whitespace-nowrap">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Recommended for you Grid */}
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                Recommended for you
              </h2>
              <p className="text-xs text-[#9CB092]">
                Tap any meal to choose Half, Regular, or Large portion
              </p>
            </div>
            <Link
              href="/menu"
              className="text-xs font-semibold text-[#90A955] hover:text-[#E9F4A3]"
            >
              See more →
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {filteredItems.map((item) => {
              const closed = item.remainingPreorderQuota === 0;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setSelectedItem(item);
                    }
                  }}
                  style={{ backgroundColor: item.cardBg }}
                  className="group relative rounded-[1.6rem] p-3.5 sm:p-4 text-[#132613] flex flex-col justify-between min-h-[235px] sm:min-h-[260px] cursor-pointer transition-transform hover:-translate-y-1 shadow-lg"
                >
                  <div>
                    <h3 className="font-display text-lg sm:text-xl font-bold leading-tight text-[#132613] line-clamp-1">
                      {item.name}
                    </h3>
                    <div className="mt-1.5 flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-bold text-[#132613]">
                        <Star className="w-3 h-3 fill-[#4C762D] text-[#4C762D]" />
                        {item.rating}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wide text-[#233F21]/80">
                        {closed
                          ? "Closed"
                          : `${item.remainingPreorderQuota} left`}
                      </span>
                    </div>
                  </div>

                  <div className="my-2 flex items-center justify-center">
                    <DishArtwork
                      artwork={item.artwork}
                      imageUrl={item.imageUrl}
                      alt={item.name}
                      className="w-24 h-24 sm:w-28 sm:h-28 group-hover:scale-105 transition-transform drop-shadow-md"
                    />
                  </div>

                  <div className="rounded-full bg-white/75 backdrop-blur-sm pl-3.5 pr-1 py-1 flex items-center justify-between">
                    <span className="font-display text-base sm:text-lg font-bold text-[#132613]">
                      ₹{item.price}
                    </span>
                    <span className="w-8 h-8 rounded-full bg-[#233F21] text-white flex items-center justify-center group-hover:bg-[#132613] transition-colors">
                      <ShoppingBag className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </StudentShell>
  );
}
