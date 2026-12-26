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
  Tag,
  Utensils,
} from "lucide-react";
import { StudentShell } from "@/components/student-shell";
import { DishArtwork } from "@/components/dish-artwork";
import {
  FadeInView,
  SpotlightSurface,
  StaggerCard,
  StaggerGrid,
} from "@/components/motion-primitives";
import { getPortionPrice, useStudentStore } from "@/lib/student-store";

const CATEGORIES = [
  {
    id: "all",
    label: "All Meals",
    icon: Utensils,
    badgeBg: "bg-[#F97316] text-[#0F0D0B]",
  },
  {
    id: "lunch",
    label: "Lunch Bowls",
    icon: Flame,
    badgeBg: "bg-[#FDE68A] text-[#0F0D0B]",
  },
  {
    id: "snacks",
    label: "Hot & Cold Brews",
    icon: Coffee,
    badgeBg: "bg-[#FAF6F0] text-[#0F0D0B]",
  },
  {
    id: "dinner",
    label: "Dinner",
    icon: Sun,
    badgeBg: "bg-[#FDBA74] text-[#0F0D0B]",
  },
  {
    id: "breakfast",
    label: "Breakfast",
    icon: Sparkles,
    badgeBg: "bg-[#FED7AA] text-[#0F0D0B]",
  },
];

export default function StudentDashboardPage() {
  const { menus, menuItems, bookings, setSelectedItem, isLiveBackend } =
    useStudentStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [smartPickOnly, setSmartPickOnly] = useState(false);

  const menuById = useMemo(
    () => new Map(menus.map((m) => [m.id, m])),
    [menus]
  );

  const activeBooking = bookings.find(
    (b) =>
      b.status === "ready" || b.status === "preparing" || b.status === "ordered"
  );
  const featuredMenu =
    menus.find((m) => m.dateLabel === "Today" && m.status !== "closed") ??
    menus.find((m) => m.status !== "closed") ??
    menus[0];

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      const parent = menuById.get(item.menuId);
      if (!parent || parent.status === "closed") return false;
      if (!item.isAvailable || !item.orderableInAdvance) return false;
      if (item.remainingPreorderQuota <= 0) return false;

      const matchesCat =
        activeCategory === "all" || item.mealPeriod === activeCategory;
      const matchesSearch =
        q === "" ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchesSmart = !smartPickOnly || item.wasteSavedPct >= 92;
      return matchesCat && matchesSearch && matchesSmart;
    });
  }, [menuItems, menuById, activeCategory, searchQuery, smartPickOnly]);

  const surplusItems = useMemo(
    () => filteredItems.filter((i) => i.surplusDiscountPct > 0),
    [filteredItems]
  );

  const spotlightItem = surplusItems[0] ?? filteredItems[0];

  return (
    <StudentShell>
      <div className="space-y-6">
        {/* Search Bar + Smart Pick Pill */}
        <FadeInView>
          <div className="flex items-center gap-2 rounded-full bg-[#1C1814] border border-[#FAF6F0]/12 p-1.5 pl-4 shadow-lg">
            <Search className="w-4 h-4 text-[#B8AFA6] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search thali, wraps, coffee..."
              className="flex-1 bg-transparent text-sm text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none min-w-0"
            />
            <button
              type="button"
              onClick={() => setSmartPickOnly((prev) => !prev)}
              className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                smartPickOnly
                  ? "bg-[#FDE68A] text-[#0F0D0B] shadow"
                  : "bg-[#F97316] text-[#0F0D0B] hover:bg-[#FB923C]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{smartPickOnly ? "Low-Waste On" : "Smart Pick"}</span>
            </button>
          </div>
        </FadeInView>

        {/* Active Digital Token Strip */}
        {activeBooking && (
          <FadeInView delay={0.04}>
            <Link href="/pickup" className="block">
              <SpotlightSurface className="rounded-3xl bg-[#1C1814] border border-[#F97316]/35 p-4 hover:border-[#F59E0B]/65 transition-all shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F97316] to-[#F59E0B] text-[#0F0D0B] flex items-center justify-center shrink-0">
                      <QrCode className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FDE68A] text-[#0F0D0B]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0F0D0B] animate-pulse" />
                          {activeBooking.status}
                        </span>
                        <span className="text-xs font-mono text-[#F97316] font-semibold">
                          {activeBooking.tokenCode}
                        </span>
                      </div>
                      <p className="font-display text-lg font-bold text-[#FAF6F0] leading-tight mt-0.5">
                        {activeBooking.itemName} ({activeBooking.portion})
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <div className="text-right">
                      <p className="text-[#FAF6F0] font-semibold">
                        {activeBooking.pickupSlotLabel}
                      </p>
                      <p className="text-[#B8AFA6]">
                        {activeBooking.counter} • Est.{" "}
                        {activeBooking.estWaitMins ?? 2}m wait
                      </p>
                    </div>
                    <span className="px-3.5 py-2 rounded-full bg-[#FAF6F0] text-[#0F0D0B] font-bold text-xs shadow">
                      Show QR
                    </span>
                  </div>
                </div>
              </SpotlightSurface>
            </Link>
          </FadeInView>
        )}

        {/* Warm Cream & Burnt Saffron Hero Card */}
        <FadeInView delay={0.07}>
          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FAF6F0]">
                  {surplusItems.length > 0
                    ? "Flash Surplus Rescue"
                    : "Pre-Order & Skip Queues"}
                </h2>
                {isLiveBackend && (
                  <span className="px-2 py-0.5 rounded-full bg-[#F97316]/20 text-[#F59E0B] text-[10px] font-bold uppercase">
                    Live
                  </span>
                )}
              </div>
              {featuredMenu && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
                  <Clock className="w-3.5 h-3.5 text-[#F97316]" />
                  {featuredMenu.cutoffRemaining}
                </span>
              )}
            </div>

            <div className="relative rounded-[1.85rem] bg-gradient-to-br from-[#FAF6F0] via-[#F5E6D3] to-[#FDBA74] text-[#0F0D0B] p-5 sm:p-7 overflow-hidden shadow-xl">
              <div className="relative z-10 max-w-[66%] sm:max-w-md space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F0D0B] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FDE68A]">
                  {surplusItems.length > 0 ? (
                    <>
                      <Tag className="w-3 h-3 text-[#F97316]" />
                      {spotlightItem?.surplusDiscountPct}% Rescue Discount
                    </>
                  ) : (
                    `${featuredMenu?.title ?? "Midday Harvest"} • Express Pickup`
                  )}
                </span>
                <h3 className="font-display text-2xl sm:text-4xl font-bold leading-[1.02] tracking-tight text-[#0F0D0B]">
                  {surplusItems.length > 0 && spotlightItem
                    ? `Rescue ${spotlightItem.name} at ₹${getPortionPrice(
                        spotlightItem.price,
                        "Regular",
                        spotlightItem.surplusDiscountPct
                      )} before counter closes`
                    : "Reserve your hot campus meal with zero queue wait"}
                </h3>
                <div className="pt-1 flex flex-wrap items-center gap-2.5">
                  {spotlightItem && (
                    <button
                      type="button"
                      onClick={() => setSelectedItem(spotlightItem)}
                      className="rounded-full bg-[#F97316] text-[#0F0D0B] px-5 py-2.5 text-xs sm:text-sm font-bold shadow-md hover:bg-[#0F0D0B] hover:text-[#FAF6F0] transition-colors cursor-pointer"
                    >
                      Pre-Order Now
                    </button>
                  )}
                  <Link
                    href="/menu"
                    className="rounded-full bg-[#0F0D0B]/10 text-[#0F0D0B] px-4 py-2.5 text-xs font-bold hover:bg-[#0F0D0B]/20 transition-colors"
                  >
                    Today&apos;s Menu →
                  </Link>
                </div>
              </div>

              <div className="absolute -right-4 sm:right-6 bottom-0 sm:top-1/2 sm:-translate-y-1/2 pointer-events-none">
                <DishArtwork
                  artwork={spotlightItem?.artwork ?? "thali"}
                  imageUrl={featuredMenu?.imageUrl || spotlightItem?.imageUrl}
                  alt={spotlightItem?.name ?? "Featured campus meal"}
                  className="w-36 h-36 sm:w-48 sm:h-48 drop-shadow-xl"
                />
              </div>
            </div>
          </section>
        </FadeInView>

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
                      ? "bg-[#29221B] border-[#F97316] text-[#FAF6F0] shadow-md"
                      : "bg-[#1C1814] border-[#FAF6F0]/10 text-[#B8AFA6] hover:text-[#FAF6F0]"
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

        {/* Recommended Available Grid — Warm Cream Cards on Espresso Dark */}
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FAF6F0]">
                Available Right Now
              </h2>
              <p className="text-xs text-[#B8AFA6]">
                Tap any dish to pick portion size, pickup slot &amp; pre-pay
              </p>
            </div>
            <Link
              href="/menu"
              className="text-xs font-semibold text-[#F97316] hover:text-[#FDE68A]"
            >
              See all →
            </Link>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-[1.75rem] bg-[#1C1814] border border-[#FAF6F0]/10 p-8 text-center space-y-2">
              <p className="font-display text-xl font-bold text-[#FAF6F0]">
                No available meals match your filter
              </p>
              <p className="text-xs text-[#B8AFA6]">
                Sold-out or unavailable items are hidden automatically.
              </p>
            </div>
          ) : (
            <StaggerGrid className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
              {filteredItems.map((item) => {
                const discounted = getPortionPrice(
                  item.price,
                  "Regular",
                  item.surplusDiscountPct
                );
                return (
                  <StaggerCard key={item.id}>
                    <div
                      onClick={() => setSelectedItem(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          setSelectedItem(item);
                        }
                      }}
                      className="group relative rounded-[1.6rem] p-3.5 sm:p-4 bg-[#FAF6F0] text-[#0F0D0B] flex flex-col justify-between min-h-[244px] sm:min-h-[268px] cursor-pointer transition-all hover:-translate-y-1 shadow-xl border border-white/60"
                    >
                      <div>
                        <h3 className="font-display text-lg sm:text-xl font-bold leading-tight text-[#0F0D0B] line-clamp-1">
                          {item.name}
                        </h3>
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE7DB] px-2.5 py-0.5 text-[11px] font-bold text-[#0F0D0B]">
                            <Star className="w-3 h-3 fill-[#F97316] text-[#F97316]" />
                            {item.rating}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wide text-[#9A3412]">
                            {item.surplusDiscountPct > 0
                              ? `-${item.surplusDiscountPct}% Rescue`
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

                      <div className="rounded-full bg-[#1C1814] text-[#FAF6F0] pl-3.5 pr-1 py-1 flex items-center justify-between shadow-md">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-display text-base sm:text-lg font-bold text-[#FDE68A]">
                            ₹{discounted}
                          </span>
                          {item.surplusDiscountPct > 0 && (
                            <span className="text-[10px] text-[#B8AFA6] line-through">
                              ₹{item.price}
                            </span>
                          )}
                        </div>
                        <span className="w-8 h-8 rounded-full bg-[#F97316] text-[#0F0D0B] flex items-center justify-center group-hover:bg-[#FB923C] transition-colors">
                          <ShoppingBag className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </StaggerCard>
                );
              })}
            </StaggerGrid>
          )}
        </section>
      </div>
    </StudentShell>
  );
}
