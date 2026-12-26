"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  Flame,
  Leaf,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Tag,
} from "lucide-react";
import { StudentShell } from "@/components/student-shell";
import { DishArtwork } from "@/components/dish-artwork";
import {
  FadeInView,
  SpotlightSurface,
  StaggerCard,
  StaggerGrid,
} from "@/components/motion-primitives";
import {
  type MealPeriod,
  type MenuItem,
  getPortionPrice,
  useStudentStore,
} from "@/lib/student-store";
import { useToast } from "@/components/toast-provider";

const PERIOD_TABS: { id: MealPeriod | "all"; label: string }[] = [
  { id: "all", label: "All Meals" },
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "snacks", label: "Snacks" },
  { id: "dinner", label: "Dinner" },
];

type DietaryChip = "all" | "surplus" | "veg" | "high_protein" | "low_waste";

export default function StudentMenuPage() {
  const {
    menus,
    menuItems,
    pickupSlots,
    setSelectedItem,
    addToCart,
    refreshLiveData,
    loadingData,
  } = useStudentStore();
  const toast = useToast();

  const [selectedDate, setSelectedDate] = useState<string>("auto");
  const [period, setPeriod] = useState<MealPeriod | "all">("all");
  const [dietaryChip, setDietaryChip] = useState<DietaryChip>("all");
  const [query, setQuery] = useState("");

  const menuById = useMemo(
    () => new Map(menus.map((m) => [m.id, m])),
    [menus]
  );

  // Rule #8: Exclude unavailable dishes, sold-out items, or closed menus.
  const availableItems = useMemo(() => {
    return menuItems.filter((item) => {
      const parent = menuById.get(item.menuId);
      if (!parent || parent.status === "closed") return false;
      if (!item.isAvailable || !item.orderableInAdvance) return false;
      return item.remainingPreorderQuota > 0;
    });
  }, [menuItems, menuById]);

  const availableMenuIds = useMemo(
    () => new Set(availableItems.map((i) => i.menuId)),
    [availableItems]
  );

  // Only list dates that actually have available dishes open for ordering.
  const dateTabs = useMemo(() => {
    const seen = new Map<string, string>();
    for (const m of menus) {
      if (m.status !== "closed" && availableMenuIds.has(m.id)) {
        if (!seen.has(m.date)) {
          seen.set(m.date, m.dateLabel);
        }
      }
    }
    return Array.from(seen.entries()).map(([date, label]) => ({ date, label }));
  }, [menus, availableMenuIds]);

  const activeDate = useMemo(() => {
    if (selectedDate === "all") return "all";
    if (dateTabs.some((t) => t.date === selectedDate)) return selectedDate;
    // Prefer "Today" by default, or first date with available items.
    const todayTab = dateTabs.find((t) => t.label === "Today");
    return todayTab?.date ?? dateTabs[0]?.date ?? "all";
  }, [selectedDate, dateTabs]);

  const visibleMenus = useMemo(() => {
    const openOnes = menus.filter(
      (m) => m.status !== "closed" && availableMenuIds.has(m.id)
    );
    if (activeDate === "all") return openOnes;
    return openOnes.filter((m) => m.date === activeDate);
  }, [menus, activeDate, availableMenuIds]);

  const visibleMenuIds = useMemo(
    () => new Set(visibleMenus.map((m) => m.id)),
    [visibleMenus]
  );

  const visiblePeriods = useMemo(() => {
    const set = new Set<MealPeriod>();
    for (const item of availableItems) {
      if (visibleMenuIds.has(item.menuId)) set.add(item.mealPeriod);
    }
    return PERIOD_TABS.filter((p) => p.id === "all" || set.has(p.id));
  }, [availableItems, visibleMenuIds]);

  const surplusCount = useMemo(
    () =>
      availableItems.filter(
        (i) => visibleMenuIds.has(i.menuId) && i.surplusDiscountPct > 0
      ).length,
    [availableItems, visibleMenuIds]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return availableItems.filter((item) => {
      if (!visibleMenuIds.has(item.menuId)) return false;
      if (period !== "all" && item.mealPeriod !== period) return false;
      if (dietaryChip === "surplus" && item.surplusDiscountPct <= 0)
        return false;
      if (
        dietaryChip === "veg" &&
        !item.dietaryTag.toLowerCase().includes("veg")
      )
        return false;
      if (
        dietaryChip === "high_protein" &&
        !item.dietaryTag.toLowerCase().includes("protein")
      )
        return false;
      if (dietaryChip === "low_waste" && item.wasteSavedPct < 92) return false;

      if (q) {
        const hit =
          item.name.toLowerCase().includes(q) ||
          item.dietaryTag.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [availableItems, visibleMenuIds, period, dietaryChip, query]);

  const handleQuickAdd = (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation();
    const menuSlots = pickupSlots.filter(
      (s) => s.menuId === item.menuId && s.capacity - s.booked > 0
    );
    const chosenSlot = menuSlots[0] ?? pickupSlots.find((s) => s.menuId === item.menuId);
    if (!chosenSlot) {
      setSelectedItem(item);
      return;
    }
    const defaultPortion = item.portions.includes("Regular")
      ? "Regular"
      : item.portions[0];
    addToCart({
      item,
      portion: defaultPortion,
      quantity: 1,
      slot: chosenSlot,
      choiceNotes: "",
    });
    toast.success(
      `Added ${item.name} (${defaultPortion}) to cart • ${chosenSlot.windowStart}`,
      "Added to Cart"
    );
  };

  const activeDateLabel =
    activeDate === "all"
      ? "All Upcoming Menus"
      : dateTabs.find((t) => t.date === activeDate)?.label ?? activeDate;

  return (
    <StudentShell>
      <div className="space-y-5 sm:space-y-6">
        {/* Header & Date Pills */}
        <FadeInView>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#90A955]">
                <Leaf className="w-3.5 h-3.5" />
                Live Available Kitchen Menu
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-0.5 leading-none">
                {activeDateLabel === "Today"
                  ? "Today's Fresh Menu"
                  : activeDateLabel === "Tomorrow"
                  ? "Tomorrow's Menu"
                  : activeDateLabel}
              </h2>
              <p className="text-xs text-[#9CB092] mt-1.5">
                Showing {filteredItems.length} in-stock dish
                {filteredItems.length === 1 ? "" : "es"} open for pre-paid pickup
              </p>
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
              <div className="inline-flex rounded-full bg-[#162A17] border border-[#90A955]/20 p-1 overflow-x-auto no-scrollbar max-w-full">
                {dateTabs.slice(0, 4).map((tab) => (
                  <button
                    key={tab.date}
                    type="button"
                    onClick={() => setSelectedDate(tab.date)}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                      activeDate === tab.date
                        ? "bg-[#E9F4A3] text-[#132613] shadow"
                        : "text-[#9CB092] hover:text-white"
                    }`}
                  >
                    <CalendarDays className="w-3 h-3" />
                    {tab.label}
                  </button>
                ))}
                {dateTabs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate("all")}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      activeDate === "all"
                        ? "bg-[#90A955] text-[#0D1B0E]"
                        : "text-[#9CB092] hover:text-white"
                    }`}
                  >
                    All ({dateTabs.length})
                  </button>
                )}
              </div>
            </div>
          </div>
        </FadeInView>

        {/* Active Meal Windows Bar */}
        {visibleMenus.length > 0 && (
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {visibleMenus.map((m) => {
              const selected = period === m.mealType;
              const isClosing = m.status === "closing_soon";
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setPeriod((prev) =>
                      prev === m.mealType ? "all" : m.mealType
                    )
                  }
                  className={`shrink-0 min-w-[205px] sm:min-w-[230px] rounded-2xl p-3.5 text-left border transition-all cursor-pointer ${
                    selected
                      ? "bg-[#233F21] border-[#E9F4A3]/60 shadow-lg"
                      : "bg-[#162A17]/90 border-[#90A955]/20 hover:border-[#90A955]/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#E9F4A3]">
                      {m.mealType} • {m.dateLabel}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isClosing
                          ? "bg-[#E9F4A3] text-[#132613] animate-pulse"
                          : "bg-[#90A955]/25 text-[#C6DC76]"
                      }`}
                    >
                      {isClosing ? "Closing Soon" : "Open"}
                    </span>
                  </div>
                  <p className="text-sm font-display font-bold text-white truncate mt-1">
                    {m.title}
                  </p>
                  <p className="text-[11px] text-[#9CB092] mt-1 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#90A955]" />
                    {m.cutoffRemaining}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* Search + Dietary & Surplus Chips */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 flex items-center gap-2.5 rounded-full bg-[#162A17] border border-[#90A955]/25 px-4 h-11 focus-within:border-[#90A955]">
              <Search className="w-4 h-4 text-[#90A955] shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dishes, bowls, brews, protein..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-[#7E9275] focus:outline-none min-w-0"
              />
            </div>

            {visiblePeriods.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {visiblePeriods.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPeriod(tab.id)}
                    className={`shrink-0 h-11 px-4 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      period === tab.id
                        ? "bg-white text-[#132613] shadow"
                        : "bg-[#162A17] text-[#B5C6AC] hover:bg-[#233F21]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: "all", label: "All Available", icon: Sparkles },
                ...(surplusCount > 0
                  ? [
                      {
                        id: "surplus" as const,
                        label: `Flash Surplus (${surplusCount})`,
                        icon: Tag,
                      },
                    ]
                  : []),
                { id: "veg", label: "Veg Picks", icon: Leaf },
                { id: "high_protein", label: "High Protein", icon: Flame },
                { id: "low_waste", label: "92%+ Zero Waste", icon: Sparkles },
              ] as const
            ).map((chip) => {
              const Icon = chip.icon;
              const active = dietaryChip === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setDietaryChip(chip.id)}
                  className={`shrink-0 h-8 px-3.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    active
                      ? chip.id === "surplus"
                        ? "bg-[#E9F4A3] text-[#132613] border-[#E9F4A3]"
                        : "bg-[#90A955] text-[#0D1B0E] border-[#90A955]"
                      : "bg-[#162A17]/80 border-[#90A955]/15 text-[#B5C6AC] hover:text-white"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Available Dishes Grid */}
        {filteredItems.length === 0 ? (
          <FadeInView>
            <div className="rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-10 text-center space-y-3">
              <p className="font-display text-2xl font-bold text-white">
                No dishes currently open for pre-order
              </p>
              <p className="text-xs text-[#9CB092] max-w-md mx-auto">
                Unavailable or sold-out items are automatically hidden. Switch to Tomorrow or check back when the next kitchen window opens.
              </p>
              {(period !== "all" ||
                dietaryChip !== "all" ||
                query !== "" ||
                dateTabs.length > 1) && (
                <button
                  type="button"
                  onClick={() => {
                    setPeriod("all");
                    setDietaryChip("all");
                    setQuery("");
                    if (dateTabs.length > 1) setSelectedDate("all");
                  }}
                  className="mt-2 h-9 px-4 rounded-full bg-[#90A955] text-[#0D1B0E] text-xs font-bold cursor-pointer"
                >
                  Show All Upcoming Dates
                </button>
              )}
            </div>
          </FadeInView>
        ) : (
          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const parentMenu = menuById.get(item.menuId);
              const finalPrice = getPortionPrice(
                item.price,
                "Regular",
                item.surplusDiscountPct
              );
              const hasSurplus = item.surplusDiscountPct > 0;
              return (
                <StaggerCard key={item.id}>
                  <SpotlightSurface
                    onClick={() => setSelectedItem(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        setSelectedItem(item);
                      }
                    }}
                    className="group rounded-[1.85rem] bg-[#162A17]/95 border border-[#90A955]/20 hover:border-[#90A955]/60 p-4 flex flex-col justify-between gap-4 transition-all hover:-translate-y-0.5 cursor-pointer shadow-lg h-full"
                  >
                    <div className="space-y-3">
                      {/* Visual Hero Strip */}
                      <div
                        style={{ backgroundColor: item.cardBg }}
                        className="relative h-36 rounded-2xl overflow-hidden flex items-center justify-center"
                      >
                        <DishArtwork
                          artwork={item.artwork}
                          imageUrl={item.imageUrl}
                          alt={item.name}
                          className="w-28 h-28 group-hover:scale-105 transition-transform duration-300 drop-shadow-md"
                        />

                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#132613]/85 text-[#E9F4A3] text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
                          {item.mealPeriod}
                          {parentMenu ? ` • ${parentMenu.dateLabel}` : ""}
                        </span>

                        {hasSurplus ? (
                          <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-[#E9F4A3] text-[#132613] text-[10px] font-black uppercase tracking-wider shadow">
                            Rescue -{item.surplusDiscountPct}%
                          </span>
                        ) : (
                          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 text-[#132613] text-[11px] font-bold">
                            <Star className="w-3 h-3 fill-[#4C762D] text-[#4C762D]" />
                            {item.rating}
                          </span>
                        )}

                        <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#132613]/80 text-white text-[10px] font-semibold">
                          {item.remainingPreorderQuota} left
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display text-2xl font-bold text-white leading-tight truncate">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#9CB092] mt-0.5 line-clamp-1">
                          {item.dietaryTag} • {item.calories} kcal •{" "}
                          {item.portions.join(" / ")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#90A955]/15 gap-2">
                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-display text-2xl font-bold text-[#90A955]">
                            ₹{finalPrice}
                          </span>
                          {hasSurplus && (
                            <span className="text-xs text-[#7E9275] line-through">
                              ₹{item.price}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-[#9CB092]">
                          Tap card for Half / Large
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleQuickAdd(e, item)}
                        className="h-10 px-4 rounded-full bg-white text-[#132613] font-bold text-xs hover:bg-[#E9F4A3] active:scale-95 transition-all inline-flex items-center gap-1.5 cursor-pointer shadow"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        Add
                      </button>
                    </div>
                  </SpotlightSurface>
                </StaggerCard>
              );
            })}
          </StaggerGrid>
        )}
      </div>
    </StudentShell>
  );
}
