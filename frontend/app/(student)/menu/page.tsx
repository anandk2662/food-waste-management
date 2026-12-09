"use client";

import React, { useMemo, useState } from "react";
import { Clock, Leaf, RefreshCw, Search, ShoppingBag, Star } from "lucide-react";
import { StudentShell } from "@/components/student-shell";
import { DishArtwork } from "@/components/dish-artwork";
import { type MealPeriod, useStudentStore } from "@/lib/student-store";

const PERIOD_TABS: { id: MealPeriod | "all"; label: string }[] = [
  { id: "all", label: "All Periods" },
  { id: "lunch", label: "Lunch" },
  { id: "snacks", label: "Snacks & Brews" },
  { id: "dinner", label: "Dinner" },
  { id: "breakfast", label: "Breakfast" },
];

export default function StudentMenuPage() {
  const { menus, menuItems, setSelectedItem, refreshLiveData, loadingData } =
    useStudentStore();
  const [selectedDate, setSelectedDate] = useState<string>("all");
  const [period, setPeriod] = useState<MealPeriod | "all">("all");
  const [query, setQuery] = useState("");

  const dateTabs = useMemo(() => {
    const seen = new Map<string, string>();
    for (const m of menus) {
      if (!seen.has(m.date)) {
        seen.set(m.date, m.dateLabel);
      }
    }
    return Array.from(seen.entries()).map(([date, label]) => ({ date, label }));
  }, [menus]);

  const activeDate =
    selectedDate === "all" || dateTabs.some((t) => t.date === selectedDate)
      ? selectedDate
      : "all";

  const visibleMenus = useMemo(() => {
    if (activeDate === "all") return menus;
    return menus.filter((m) => m.date === activeDate);
  }, [menus, activeDate]);

  const visibleMenuIds = useMemo(
    () => new Set(visibleMenus.map((m) => m.id)),
    [visibleMenus]
  );

  const menuById = useMemo(
    () => new Map(menus.map((m) => [m.id, m])),
    [menus]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchDay = visibleMenuIds.has(item.menuId);
      const matchPeriod = period === "all" || item.mealPeriod === period;
      const matchQuery =
        q === "" ||
        item.name.toLowerCase().includes(q) ||
        item.dietaryTag.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchDay && matchPeriod && matchQuery;
    });
  }, [menuItems, visibleMenuIds, period, query]);

  const headingLabel =
    activeDate === "all"
      ? "All Upcoming Menus"
      : `${dateTabs.find((t) => t.date === activeDate)?.label ?? activeDate}'s Menu`;

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#90A955]">
              <Leaf className="w-3.5 h-3.5" />
              Pre-Order Menu
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-0.5">
              {headingLabel}
            </h2>
          </div>

          <div className="flex items-center gap-2 self-start max-w-full">
            <button
              type="button"
              onClick={() => void refreshLiveData()}
              className="w-9 h-9 rounded-full bg-[#162A17] border border-[#90A955]/20 flex items-center justify-center text-[#90A955] hover:bg-[#233F21] cursor-pointer shrink-0"
              title="Refresh menus"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingData ? "animate-spin" : ""}`}
              />
            </button>
            <div className="inline-flex rounded-full bg-[#162A17] border border-[#90A955]/20 p-1 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedDate("all")}
                className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  activeDate === "all"
                    ? "bg-[#90A955] text-[#0D1B0E]"
                    : "text-[#9CB092] hover:text-white"
                }`}
              >
                All ({menus.length})
              </button>
              {dateTabs.map((tab) => (
                <button
                  key={tab.date}
                  type="button"
                  onClick={() => setSelectedDate(tab.date)}
                  className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    activeDate === tab.date
                      ? "bg-[#E9F4A3] text-[#132613]"
                      : "text-[#9CB092] hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Meal Window Status Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {visibleMenus.map((m) => {
            const isClosed = m.status === "closed";
            const isClosing = m.status === "closing_soon";
            return (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  setPeriod((prev) => (prev === m.mealType ? "all" : m.mealType))
                }
                className={`rounded-2xl p-3.5 text-left border transition-all cursor-pointer ${
                  period === m.mealType
                    ? "bg-[#233F21] border-[#90A955]"
                    : "bg-[#162A17] border-[#90A955]/15 hover:border-[#90A955]/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-white capitalize">
                    {m.mealType} • {m.dateLabel}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      isClosed
                        ? "bg-[#E87A64]/20 text-[#E87A64]"
                        : isClosing
                        ? "bg-[#E9F4A3] text-[#132613]"
                        : "bg-[#90A955]/25 text-[#C6DC76]"
                    }`}
                  >
                    {isClosed ? "Closed" : isClosing ? "Closing Soon" : "Open"}
                  </span>
                </div>
                <p className="text-xs font-semibold text-white truncate mt-1">
                  {m.title}
                </p>
                <p className="text-[11px] text-[#9CB092] mt-1 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#90A955]" />
                  Cutoff {m.closeTime}
                </p>
                {m.imageUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={m.imageUrl}
                    alt={m.title}
                    loading="lazy"
                    className="mt-2.5 h-16 w-full rounded-xl object-cover border border-[#90A955]/20"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Search & Period Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2 rounded-full bg-[#162A17] border border-[#90A955]/20 px-4 h-11">
            <Search className="w-4 h-4 text-[#9CB092]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter dishes, vegan, gluten-free..."
              className="flex-1 bg-transparent text-sm text-white placeholder:text-[#7E9275] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {PERIOD_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriod(tab.id)}
                className={`shrink-0 h-11 px-4 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  period === tab.id
                    ? "bg-white text-[#132613]"
                    : "bg-[#162A17] text-[#B5C6AC] hover:bg-[#233F21]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Cards Grid */}
        {filteredItems.length === 0 ? (
          <div className="rounded-[1.75rem] bg-[#162A17] border border-[#90A955]/20 p-10 text-center space-y-2">
            <p className="font-display text-2xl font-bold text-white">
              No dishes available for this selection
            </p>
            <p className="text-xs text-[#9CB092]">
              Kitchen staff may still be adding food items, or try switching dates and filters.
            </p>
            {(period !== "all" || activeDate !== "all" || query !== "") && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDate("all");
                  setPeriod("all");
                  setQuery("");
                }}
                className="mt-2 h-9 px-4 rounded-full bg-[#90A955] text-[#0D1B0E] text-xs font-bold cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const parentMenu = menuById.get(item.menuId);
              const isClosed = item.remainingPreorderQuota === 0;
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
                  className="group rounded-[1.75rem] bg-[#162A17] border border-[#90A955]/20 hover:border-[#90A955]/60 p-4 flex flex-col justify-between gap-4 transition-all cursor-pointer"
                >
                  <div className="flex gap-4 items-center">
                    <div
                      style={{ backgroundColor: item.cardBg }}
                      className="w-24 h-24 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden"
                    >
                      <DishArtwork
                        artwork={item.artwork}
                        imageUrl={item.imageUrl}
                        alt={item.name}
                        className="w-20 h-20 group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#233F21] text-[#E9F4A3]">
                          {item.mealPeriod}
                          {parentMenu ? ` • ${parentMenu.dateLabel}` : ""}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E9F4A3]">
                          <Star className="w-3 h-3 fill-[#E9F4A3]" />
                          {item.rating}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-white mt-1 truncate">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#9CB092] mt-0.5">
                        {item.dietaryTag} • {item.calories} kcal
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#90A955]/15">
                    <div>
                      <span className="font-display text-xl font-bold text-[#90A955]">
                        ₹{item.price}
                      </span>
                      <span className="text-xs text-[#9CB092] ml-2">
                        {isClosed
                          ? "Pre-order closed"
                          : `${item.portions.join(" / ")}`}
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#132613] px-3.5 py-2 text-xs font-bold group-hover:bg-[#E9F4A3] transition-colors">
                      <ShoppingBag className="w-3.5 h-3.5" />
                      {isClosed ? "Details" : "Pre-Order"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </StudentShell>
  );
}
