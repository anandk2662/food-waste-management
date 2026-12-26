"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import {
  CalendarDays,
  CalendarRange,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Tag,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import { ImageUploadField } from "@/components/image-upload-field";
import {
  type ManagedMenu,
  type ManagedMenuItem,
  type MealPeriod,
  type PortionSize,
  useKitchenStore,
} from "@/lib/kitchen-store";
import { useToast } from "@/components/toast-provider";

const ARTWORKS = [
  { id: "thali", label: "Thali Bowl" },
  { id: "paneer-wrap", label: "Wrap" },
  { id: "dosa", label: "Dosa Plate" },
  { id: "khichdi", label: "Comfort Bowl" },
  { id: "parfait", label: "Parfait Cup" },
  { id: "oat-cappuccino", label: "Cappuccino" },
  { id: "matcha-latte", label: "Matcha Iced" },
  { id: "masala-chai", label: "Masala Chai" },
];

const CARD_COLORS = ["#FAF6F0", "#E7D7C1", "#F5E6D3", "#FED7AA", "#FDE68A"];
const ALL_PORTIONS: PortionSize[] = ["Half", "Regular", "Large"];

function toLocalIso(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

const emptySubscribe = () => () => {};
let cachedTodayIso = "";
let cachedTomorrowIso = "";

function getTodayIsoSnapshot(): string {
  if (!cachedTodayIso) {
    const now = new Date();
    const tmrw = new Date(now);
    tmrw.setDate(now.getDate() + 1);
    cachedTodayIso = toLocalIso(now);
    cachedTomorrowIso = toLocalIso(tmrw);
  }
  return cachedTodayIso;
}

function getTomorrowIsoSnapshot(): string {
  getTodayIsoSnapshot();
  return cachedTomorrowIso;
}

interface DishFormState {
  name: string;
  subtitle: string;
  description: string;
  category: string;
  artwork: string;
  imageUrl: string;
  cardBg: string;
  portions: PortionSize[];
  unit: string;
  price: string;
  counterPrice: string;
  calories: string;
  dietaryTag: string;
  prepTag: string;
  preorderQuota: string;
  wasteSavedPct: string;
  orderableInAdvance: boolean;
}

const EMPTY_DISH_FORM: DishFormState = {
  name: "",
  subtitle: "Chef's Fresh Special",
  description: "",
  category: "Bowls & Thali",
  artwork: "thali",
  imageUrl: "",
  cardBg: "#FAF6F0",
  portions: ["Half", "Regular", "Large"],
  unit: "plate",
  price: "75",
  counterPrice: "95",
  calories: "450",
  dietaryTag: "Veg • Fresh",
  prepTag: "Smart Pick",
  preorderQuota: "50",
  wasteSavedPct: "92",
  orderableInAdvance: true,
};

export default function MenusManagementPage() {
  const {
    menus,
    toggleMenuStatus,
    addMenu,
    scheduleBulkMenus,
    updateMenu,
    deleteMenu,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    addPickupSlot,
    deletePickupSlot,
  } = useKitchenStore();
  const toast = useToast();

  // Client-only today / tomorrow ISO strings for cacheComponents compatibility.
  const todayIso = useSyncExternalStore(emptySubscribe, getTodayIsoSnapshot, () => "");
  const tomorrowIso = useSyncExternalStore(emptySubscribe, getTomorrowIsoSnapshot, () => "");
  const [dateFilter, setDateFilter] = useState<string>("all");

  // Create menu modal
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [mealType, setMealType] = useState<MealPeriod>("lunch");
  const [menuDate, setMenuDate] = useState("");
  const [openTime, setOpenTime] = useState("08:00 AM");
  const [closeTime, setCloseTime] = useState("11:15 AM");
  const [menuImageUrl, setMenuImageUrl] = useState("");
  const [copyFromLatest, setCopyFromLatest] = useState(true);
  const [savingMenu, setSavingMenu] = useState(false);

  // Edit menu modal
  const [editingMenu, setEditingMenu] = useState<ManagedMenu | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editMealType, setEditMealType] = useState<MealPeriod>("lunch");
  const [editDate, setEditDate] = useState("");
  const [editOpenTime, setEditOpenTime] = useState("");
  const [editCloseTime, setEditCloseTime] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");

  // Add / Edit food item modal
  const [dishModalTarget, setDishModalTarget] = useState<{
    menuId: string;
    menuTitle: string;
    editingItem: ManagedMenuItem | null;
  } | null>(null);
  const [dishForm, setDishForm] = useState<DishFormState>(EMPTY_DISH_FORM);
  const [savingDish, setSavingDish] = useState(false);

  // Recurring Week / Month Schedule modal
  const [showSchedule, setShowSchedule] = useState(false);
  const [schedMode, setSchedMode] = useState<"week" | "month" | "custom">("week");
  const [schedDays, setSchedDays] = useState("7");
  const [schedWeekdays, setSchedWeekdays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [schedTitle, setSchedTitle] = useState("Weekday Harvest Lunch");
  const [schedMealType, setSchedMealType] = useState<MealPeriod>("lunch");
  const [schedStartDate, setSchedStartDate] = useState("");
  const [schedOpenTime, setSchedOpenTime] = useState("07:00 AM");
  const [schedCloseTime, setSchedCloseTime] = useState("11:15 AM");
  const [schedSourceId, setSchedSourceId] = useState("");
  const [schedSkipExisting, setSchedSkipExisting] = useState(true);
  const [savingSchedule, setSavingSchedule] = useState(false);

  // Add pickup slot modal
  const [slotModalMenu, setSlotModalMenu] = useState<ManagedMenu | null>(null);
  const [slotStart, setSlotStart] = useState("12:15 PM");
  const [slotEnd, setSlotEnd] = useState("12:30 PM");
  const [slotCounter, setSlotCounter] = useState("Counter A");
  const [slotCapacity, setSlotCapacity] = useState("60");
  const [savingSlot, setSavingSlot] = useState(false);

  const uniqueDates = useMemo(() => {
    return Array.from(new Set(menus.map((m) => m.date))).sort();
  }, [menus]);

  const formatDateBadge = (iso: string) => {
    if (todayIso && iso === todayIso) return `Today (${iso})`;
    if (tomorrowIso && iso === tomorrowIso) return `Tomorrow (${iso})`;
    return iso;
  };

  const visibleMenus = useMemo(() => {
    if (dateFilter === "all") return menus;
    return menus.filter((m) => m.date === dateFilter);
  }, [menus, dateFilter]);

  const openCreateModal = () => {
    setMenuDate(todayIso || tomorrowIso);
    setTitle("");
    setMenuImageUrl("");
    setCopyFromLatest(true);
    setShowCreate(true);
  };

  const handleCreateMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSavingMenu(true);
    const res = await addMenu({
      title: title.trim(),
      mealType,
      menuDate: menuDate || undefined,
      openTime,
      closeTime,
      imageUrl: menuImageUrl.trim(),
      copyFromLatest,
    });
    setSavingMenu(false);
    if (!res.ok) {
      toast.error(res.error ?? "Could not create menu.", "Menu Not Created");
      return;
    }
    toast.success(
      copyFromLatest
        ? "Menu created! You can add or customize dishes and pickup slots below."
        : "Empty menu created! Use + Add Food Item to add dishes.",
      "Menu Created"
    );
    setDateFilter("all");
    setTitle("");
    setShowCreate(false);
  };

  const openScheduleModal = () => {
    setSchedStartDate(todayIso || tomorrowIso);
    setSchedSourceId("");
    setShowSchedule(true);
  };

  const toggleSchedWeekday = (dayIdx: number) => {
    setSchedWeekdays((prev) => {
      if (prev.includes(dayIdx)) {
        if (prev.length === 1) return prev;
        return prev.filter((d) => d !== dayIdx);
      }
      return [...prev, dayIdx].sort((a, b) => a - b);
    });
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedTitle.trim()) return;
    setSavingSchedule(true);
    const res = await scheduleBulkMenus({
      title: schedTitle.trim(),
      mealType: schedMealType,
      scheduleMode: schedMode,
      startDate: schedStartDate || undefined,
      daysCount:
        schedMode === "week"
          ? 7
          : schedMode === "month"
          ? 30
          : Math.min(31, Math.max(1, Number(schedDays) || 7)),
      weekdays: schedWeekdays,
      openTime: schedOpenTime,
      closeTime: schedCloseTime,
      sourceMenuId: schedSourceId || undefined,
      copyFromLatest: true,
      skipExisting: schedSkipExisting,
    });
    setSavingSchedule(false);
    if (!res.ok) {
      toast.error(res.error ?? "Could not schedule menus.", "Schedule Failed");
      return;
    }
    toast.success(
      `Published ${res.createdCount ?? 0} recurring menu(s)${
        res.skippedCount ? ` (${res.skippedCount} existing skipped)` : ""
      }.`,
      "Schedule Published"
    );
    setDateFilter("all");
    setShowSchedule(false);
  };

  const handleToggleAvailability = async (menuId: string, item: ManagedMenuItem) => {
    const next = !item.isAvailable;
    const res = await updateMenuItem(menuId, item.id, { isAvailable: next });
    if (!res.ok) {
      toast.error(res.error ?? "Could not update availability.", "Update Failed");
      return;
    }
    toast.info(
      next
        ? `${item.name} is now visible in active student menus.`
        : `${item.name} marked unavailable & hidden from student menus.`,
      next ? "Dish Available" : "Dish Hidden"
    );
  };

  const handleSetSurplusDiscount = async (
    menuId: string,
    item: ManagedMenuItem,
    discountPct: number
  ) => {
    const res = await updateMenuItem(menuId, item.id, {
      surplusDiscountPct: discountPct,
    });
    if (!res.ok) {
      toast.error(res.error ?? "Could not update discount.", "Discount Failed");
      return;
    }
    toast.success(
      discountPct > 0
        ? `${item.name} marked with ${discountPct}% Flash Rescue Discount.`
        : `Cleared surplus discount on ${item.name}.`,
      discountPct > 0 ? "Flash Surplus Active" : "Discount Cleared"
    );
  };

  const openEditMenu = (m: ManagedMenu) => {
    setEditingMenu(m);
    setEditTitle(m.title);
    setEditMealType(m.mealType);
    setEditDate(m.date);
    setEditOpenTime(m.openClock);
    setEditCloseTime(m.closeClock);
    setEditImageUrl(m.imageUrl);
  };

  const handleEditMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMenu) return;
    setSavingMenu(true);
    const res = await updateMenu(editingMenu.id, {
      title: editTitle.trim(),
      mealType: editMealType,
      menuDate: editDate || undefined,
      openTime: editOpenTime,
      closeTime: editCloseTime,
      imageUrl: editImageUrl.trim(),
    });
    setSavingMenu(false);
    if (!res.ok) {
      toast.error(res.error ?? "Could not update menu.", "Update Failed");
      return;
    }
    toast.success("Menu details updated.", "Menu Saved");
    setEditingMenu(null);
  };

  const handleDeleteMenu = async (m: ManagedMenu) => {
    const res = await deleteMenu(m.id);
    if (!res.ok) {
      toast.error(res.error ?? "Could not remove menu.", "Delete Failed");
      return;
    }
    toast.success(`Removed "${m.title}".`, "Menu Cancelled");
  };

  const openAddDish = (m: ManagedMenu) => {
    setDishForm(EMPTY_DISH_FORM);
    setDishModalTarget({ menuId: m.id, menuTitle: m.title, editingItem: null });
  };

  const openEditDish = (m: ManagedMenu, item: ManagedMenuItem) => {
    setDishForm({
      name: item.name,
      subtitle: item.subtitle,
      description: item.description,
      category: item.category,
      artwork: item.artwork,
      imageUrl: item.imageUrl,
      cardBg: item.cardBg,
      portions: item.portions.length ? item.portions : ["Half", "Regular", "Large"],
      unit: item.unit,
      price: String(item.price),
      counterPrice: String(item.counterPrice),
      calories: String(item.calories),
      dietaryTag: item.dietaryTag,
      prepTag: item.prepTag,
      preorderQuota: String(item.preorderQuota),
      wasteSavedPct: String(item.wasteSavedPct),
      orderableInAdvance: item.orderableInAdvance,
    });
    setDishModalTarget({ menuId: m.id, menuTitle: m.title, editingItem: item });
  };

  const togglePortion = (p: PortionSize) => {
    setDishForm((prev) => {
      const exists = prev.portions.includes(p);
      if (exists && prev.portions.length === 1) return prev;
      return {
        ...prev,
        portions: exists
          ? prev.portions.filter((x) => x !== p)
          : [...prev.portions, p],
      };
    });
  };

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishModalTarget) return;
    const price = Number(dishForm.price);
    const counterPrice = Number(dishForm.counterPrice) || price + 15;
    if (!(price > 0)) {
      toast.error("Price must be greater than 0.", "Invalid Price");
      return;
    }
    setSavingDish(true);
    const payload = {
      name: dishForm.name.trim(),
      subtitle: dishForm.subtitle.trim(),
      description: dishForm.description.trim(),
      category: dishForm.category.trim(),
      artwork: dishForm.artwork,
      imageUrl: dishForm.imageUrl.trim(),
      cardBg: dishForm.cardBg,
      portions: dishForm.portions,
      unit: dishForm.unit.trim() || "plate",
      price,
      counterPrice,
      calories: Math.max(0, Number(dishForm.calories) || 0),
      dietaryTag: dishForm.dietaryTag.trim(),
      prepTag: dishForm.prepTag.trim(),
      preorderQuota: Math.max(0, Number(dishForm.preorderQuota) || 0),
      orderableInAdvance: dishForm.orderableInAdvance,
      wasteSavedPct: Math.min(100, Math.max(0, Number(dishForm.wasteSavedPct) || 90)),
    };

    const res = dishModalTarget.editingItem
      ? await updateMenuItem(
          dishModalTarget.menuId,
          dishModalTarget.editingItem.id,
          payload
        )
      : await addMenuItem(dishModalTarget.menuId, payload);

    setSavingDish(false);
    if (!res.ok) {
      toast.error(res.error ?? "Could not save dish.", "Save Failed");
      return;
    }
    toast.success(
      dishModalTarget.editingItem
        ? `${payload.name} updated.`
        : `${payload.name} added to menu & production sheet.`,
      dishModalTarget.editingItem ? "Dish Updated" : "Dish Added"
    );
    setDishModalTarget(null);
  };

  const handleDeleteDish = async (menuId: string, item: ManagedMenuItem) => {
    const res = await deleteMenuItem(menuId, item.id);
    if (!res.ok) {
      toast.error(res.error ?? "Could not remove dish.", "Delete Blocked");
      return;
    }
    toast.success(`${item.name} removed from menu.`, "Dish Removed");
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotModalMenu) return;
    setSavingSlot(true);
    const res = await addPickupSlot(slotModalMenu.id, {
      startTime: slotStart,
      endTime: slotEnd,
      counter: slotCounter.trim() || "Counter A",
      capacity: Math.max(1, Number(slotCapacity) || 60),
    });
    setSavingSlot(false);
    if (!res.ok) {
      toast.error(res.error ?? "Could not add pickup slot.", "Slot Error");
      return;
    }
    toast.success("Pickup window added to menu.", "Slot Added");
    setSlotModalMenu(null);
  };

  const handleDeleteSlot = async (menuId: string, slotId: string) => {
    const res = await deletePickupSlot(menuId, slotId);
    if (!res.ok) {
      toast.error(res.error ?? "Could not delete slot.", "Delete Blocked");
      return;
    }
    toast.success("Pickup window removed.", "Slot Removed");
  };

  return (
    <KitchenShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F97316]">
              <UtensilsCrossed className="w-3.5 h-3.5" />
              Admin &amp; Kitchen Menu Controls
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF6F0] mt-0.5">
              Meal Periods, Dishes &amp; Pickup Slots
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start">
            <button
              type="button"
              onClick={openScheduleModal}
              className="h-11 px-4 rounded-full bg-[#29221B] border border-[#F97316]/35 text-[#FDE68A] font-bold text-xs inline-flex items-center gap-2 hover:bg-[#F97316] hover:text-[#0F0D0B] transition-colors cursor-pointer"
            >
              <CalendarRange className="w-4 h-4" />
              Schedule Week / Month
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="h-11 px-5 rounded-full bg-white text-[#0F0D0B] font-bold text-xs inline-flex items-center gap-2 hover:bg-[#FDE68A] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Meal Menu
            </button>
          </div>
        </div>

        {/* Date Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setDateFilter("all")}
            className={`shrink-0 h-9 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              dateFilter === "all"
                ? "bg-[#F97316] text-[#0F0D0B]"
                : "bg-[#1C1814] text-[#D6CFC7] hover:bg-[#29221B]"
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            All Dates ({menus.length})
          </button>
          {uniqueDates.map((d) => {
            const count = menus.filter((m) => m.date === d).length;
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDateFilter(d)}
                className={`shrink-0 h-9 px-4 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  dateFilter === d
                    ? "bg-[#FDE68A] text-[#0F0D0B]"
                    : "bg-[#1C1814] text-[#D6CFC7] hover:bg-[#29221B]"
                }`}
              >
                {formatDateBadge(d)} ({count})
              </button>
            );
          })}
        </div>

        {visibleMenus.length === 0 ? (
          <div className="rounded-[2rem] bg-[#1C1814] border border-[#F97316]/20 p-10 text-center space-y-3">
            <p className="font-display text-2xl font-bold text-[#FAF6F0]">
              No menus found for this filter
            </p>
            <p className="text-xs text-[#B8AFA6]">
              Create a new meal menu to publish dishes and pickup slots.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {visibleMenus.map((m) => {
              const statusPill =
                m.status === "open"
                  ? "bg-[#F97316] text-[#0F0D0B]"
                  : m.status === "closing_soon"
                  ? "bg-[#FDE68A] text-[#0F0D0B]"
                  : "bg-[#F43F5E]/20 text-[#FDA4AF]";

              return (
                <div
                  key={m.id}
                  className="rounded-[1.75rem] bg-[#1C1814] border border-[#F97316]/20 p-5 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {m.imageUrl && (
                      <div className="relative h-32 w-full rounded-2xl overflow-hidden border border-[#F97316]/20 bg-[#120F0D]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={m.imageUrl}
                          alt={m.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
                          <span>{formatDateBadge(m.date)}</span>
                          <span>•</span>
                          <span>{m.mealType}</span>
                        </span>
                        <h3 className="font-display text-2xl font-bold text-[#FAF6F0] mt-0.5 truncate">
                          {m.title}
                        </h3>
                        <p className="text-xs text-[#B8AFA6] flex items-center gap-1.5 mt-1">
                          <Clock className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                          Pre-order: {m.openTime} – {m.closeTime} ({m.items.length}{" "}
                          dishes)
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditMenu(m)}
                          title="Edit menu title, date or cutoff"
                          className="w-8 h-8 rounded-full bg-[#120F0D] text-[#FDE68A] hover:bg-[#29221B] flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteMenu(m)}
                          title="Cancel/remove menu"
                          className="w-8 h-8 rounded-full bg-[#120F0D] text-[#FDA4AF] hover:bg-[#F43F5E]/20 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleMenuStatus(m.id)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-opacity hover:opacity-85 ${statusPill}`}
                          title="Click to close or reopen pre-orders"
                        >
                          {m.status.replace("_", " ")}
                        </button>
                      </div>
                    </div>

                    {/* Dishes in Menu */}
                    <div className="space-y-2.5 pt-3 border-t border-[#F97316]/15">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#B8AFA6]">
                          Dishes &amp; Food Items ({m.items.length})
                        </p>
                        <button
                          type="button"
                          onClick={() => openAddDish(m)}
                          className="h-7 px-3 rounded-full bg-[#29221B] hover:bg-[#F97316] text-[#FDE68A] hover:text-[#0F0D0B] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          Add Food Item
                        </button>
                      </div>

                      {m.items.length === 0 ? (
                        <div className="rounded-2xl bg-[#120F0D] border border-dashed border-[#F97316]/25 p-4 text-center">
                          <p className="text-xs text-[#B8AFA6]">
                            No dishes in this menu yet. Add food items so students can pre-order.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {m.items.map((item) => (
                            <div
                              key={item.id}
                              className={`rounded-2xl bg-[#120F0D] border p-3 space-y-2.5 ${
                                item.isAvailable
                                  ? "border-[#F97316]/15"
                                  : "border-[#F43F5E]/35 opacity-75"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  {item.imageUrl ? (
                                    /* eslint-disable-next-line @next/next/no-img-element */
                                    <img
                                      src={item.imageUrl}
                                      alt={item.name}
                                      className="w-10 h-10 rounded-xl shrink-0 object-cover border border-[#F97316]/30"
                                    />
                                  ) : (
                                    <span
                                      style={{ backgroundColor: item.cardBg }}
                                      className="w-10 h-10 rounded-xl shrink-0 border border-white/10"
                                    />
                                  )}
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <p className="text-sm font-bold text-[#FAF6F0] truncate">
                                        {item.name}
                                      </p>
                                      {!item.isAvailable && (
                                        <span className="px-2 py-0.5 rounded-full bg-[#F43F5E]/20 text-[#FDA4AF] text-[9px] font-bold uppercase">
                                          Hidden
                                        </span>
                                      )}
                                      {item.surplusDiscountPct > 0 && (
                                        <span className="px-2 py-0.5 rounded-full bg-[#FDE68A] text-[#0F0D0B] text-[9px] font-black uppercase">
                                          -{item.surplusDiscountPct}% Rescue
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-[#B8AFA6] truncate">
                                      ₹{item.price} pre-order • ₹{item.counterPrice} counter •{" "}
                                      {item.remainingPreorderQuota}/{item.preorderQuota} left •{" "}
                                      {item.portions.join("/")}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleAvailability(m.id, item)}
                                    title={
                                      item.isAvailable
                                        ? "Mark unavailable (hide from student menu)"
                                        : "Mark available (show in student menu)"
                                    }
                                    className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                                      item.isAvailable
                                        ? "bg-[#29221B] text-[#F97316] hover:bg-[#F97316] hover:text-[#0F0D0B]"
                                        : "bg-[#F43F5E]/20 text-[#FDA4AF] hover:bg-[#F43F5E]/35"
                                    }`}
                                  >
                                    {item.isAvailable ? (
                                      <Eye className="w-3.5 h-3.5" />
                                    ) : (
                                      <EyeOff className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditDish(m, item)}
                                    title={`Edit ${item.name}`}
                                    className="w-8 h-8 rounded-full bg-[#1C1814] text-[#FDE68A] hover:bg-[#29221B] flex items-center justify-center cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteDish(m.id, item)}
                                    title={`Remove ${item.name}`}
                                    className="w-8 h-8 rounded-full bg-[#1C1814] text-[#FDA4AF] hover:bg-[#F43F5E]/20 flex items-center justify-center cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* Surplus Discount Quick Chips */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F97316]/10 text-[10px]">
                                <span className="inline-flex items-center gap-1 text-[#B8AFA6] font-semibold">
                                  <Tag className="w-3 h-3 text-[#F97316]" />
                                  Surplus Rescue Discount:
                                </span>
                                <div className="flex items-center gap-1">
                                  {[0, 20, 35, 50].map((pct) => (
                                    <button
                                      key={pct}
                                      type="button"
                                      onClick={() =>
                                        void handleSetSurplusDiscount(m.id, item, pct)
                                      }
                                      className={`px-2 py-0.5 rounded-full font-bold cursor-pointer transition-colors ${
                                        item.surplusDiscountPct === pct
                                          ? pct === 0
                                            ? "bg-[#29221B] text-[#FAF6F0]"
                                            : "bg-[#FDE68A] text-[#0F0D0B]"
                                          : "bg-[#1C1814] text-[#B8AFA6] hover:text-[#FAF6F0]"
                                      }`}
                                    >
                                      {pct === 0 ? "Normal" : `-${pct}%`}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Pickup Slot Capacity Bars */}
                    <div className="space-y-2.5 pt-3 border-t border-[#F97316]/15">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#B8AFA6]">
                          Pickup Windows Capacity ({m.slots.length})
                        </p>
                        <button
                          type="button"
                          onClick={() => setSlotModalMenu(m)}
                          className="h-7 px-3 rounded-full bg-[#120F0D] hover:bg-[#29221B] text-[#FDE68A] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors border border-[#F97316]/20"
                        >
                          <Plus className="w-3 h-3" />
                          Add Slot
                        </button>
                      </div>

                      {m.slots.length === 0 ? (
                        <p className="text-xs text-[#B8AFA6]">
                          No pickup slots configured yet.
                        </p>
                      ) : (
                        m.slots.map((slot) => {
                          const pct =
                            slot.capacity > 0
                              ? Math.min(100, Math.round((slot.booked / slot.capacity) * 100))
                              : 0;
                          return (
                            <div key={slot.id} className="space-y-1">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="text-[#FAF6F0] font-semibold truncate">
                                  {slot.label}{" "}
                                  <span className="text-[#B8AFA6] font-normal">
                                    ({slot.counter})
                                  </span>
                                </span>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-[#F97316] font-mono">
                                    {slot.booked}/{slot.capacity} ({pct}%)
                                  </span>
                                  {slot.booked === 0 && (
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteSlot(m.id, slot.id)}
                                      title="Delete empty slot"
                                      className="text-[#FDA4AF] hover:text-[#FAF6F0] cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="h-2 rounded-full bg-[#120F0D] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#F97316]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Create Menu Modal */}
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <form
              onSubmit={handleCreateMenu}
              className="w-full max-w-md rounded-[2rem] bg-[#1C1814] border border-[#F97316]/30 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
                  Create Meal Menu
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="w-9 h-9 rounded-full bg-[#120F0D] flex items-center justify-center text-[#FAF6F0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#B8AFA6]">
                    Menu Date
                  </label>
                  <div className="flex gap-1.5">
                    {todayIso && (
                      <button
                        type="button"
                        onClick={() => setMenuDate(todayIso)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                          menuDate === todayIso
                            ? "bg-[#F97316] text-[#0F0D0B]"
                            : "bg-[#120F0D] text-[#B8AFA6]"
                        }`}
                      >
                        Today
                      </button>
                    )}
                    {tomorrowIso && (
                      <button
                        type="button"
                        onClick={() => setMenuDate(tomorrowIso)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                          menuDate === tomorrowIso
                            ? "bg-[#FDE68A] text-[#0F0D0B]"
                            : "bg-[#120F0D] text-[#B8AFA6]"
                        }`}
                      >
                        Tomorrow
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="date"
                  value={menuDate}
                  min={todayIso || undefined}
                  onChange={(e) => setMenuDate(e.target.value)}
                  required
                  className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-4 text-sm text-[#FAF6F0] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                  Menu Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Harvest Midday Special"
                  required
                  className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-4 text-sm text-[#FAF6F0] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                  Meal Period
                </label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealPeriod)}
                  className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0] focus:outline-none"
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="snacks">Snacks</option>
                  <option value="dinner">Dinner</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                    Opens At
                  </label>
                  <input
                    type="text"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    placeholder="08:00 AM"
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                    Cutoff Time
                  </label>
                  <input
                    type="text"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    placeholder="11:15 AM"
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
              </div>

              <ImageUploadField
                label="Menu Banner Image (Optional)"
                value={menuImageUrl}
                onChange={setMenuImageUrl}
                category="menus"
              />

              <label className="flex items-center gap-2.5 text-xs text-[#FAF6F0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={copyFromLatest}
                  onChange={(e) => setCopyFromLatest(e.target.checked)}
                  className="rounded accent-[#F97316]"
                />
                <span>
                  Copy starter dishes &amp; slots from last {mealType} menu
                </span>
              </label>

              <button
                type="submit"
                disabled={savingMenu}
                className="w-full h-12 rounded-full bg-white text-[#0F0D0B] font-bold text-sm hover:bg-[#FDE68A] disabled:opacity-60 cursor-pointer"
              >
                {savingMenu ? "Publishing..." : "Publish Menu"}
              </button>
            </form>
          </div>
        )}

        {/* Edit Menu Modal */}
        {editingMenu && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <form
              onSubmit={handleEditMenu}
              className="w-full max-w-md rounded-[2rem] bg-[#1C1814] border border-[#F97316]/30 p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
                  Edit Meal Menu
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingMenu(null)}
                  className="w-9 h-9 rounded-full bg-[#120F0D] flex items-center justify-center text-[#FAF6F0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                  Menu Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-4 text-sm text-[#FAF6F0] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                    Meal Period
                  </label>
                  <select
                    value={editMealType}
                    onChange={(e) => setEditMealType(e.target.value as MealPeriod)}
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="snacks">Snacks</option>
                    <option value="dinner">Dinner</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                    Opens At (HH:MM)
                  </label>
                  <input
                    type="text"
                    value={editOpenTime}
                    onChange={(e) => setEditOpenTime(e.target.value)}
                    placeholder="08:00"
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                    Cutoff At (HH:MM)
                  </label>
                  <input
                    type="text"
                    value={editCloseTime}
                    onChange={(e) => setEditCloseTime(e.target.value)}
                    placeholder="20:30"
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
              </div>

              <ImageUploadField
                label="Menu Banner Image (Optional)"
                value={editImageUrl}
                onChange={setEditImageUrl}
                category="menus"
              />

              <button
                type="submit"
                disabled={savingMenu}
                className="w-full h-12 rounded-full bg-white text-[#0F0D0B] font-bold text-sm hover:bg-[#FDE68A] disabled:opacity-60 cursor-pointer"
              >
                {savingMenu ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </div>
        )}

        {/* Add / Edit Food Item Modal */}
        {dishModalTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <form
              onSubmit={handleSaveDish}
              className="w-full max-w-lg rounded-[2rem] bg-[#1C1814] border border-[#F97316]/30 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
                    {dishModalTarget.menuTitle}
                  </p>
                  <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
                    {dishModalTarget.editingItem ? "Edit Food Item" : "Add Food Item"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDishModalTarget(null)}
                  className="w-9 h-9 rounded-full bg-[#120F0D] flex items-center justify-center text-[#FAF6F0] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ImageUploadField
                label="Dish Photo (Optional — falls back to illustrated artwork)"
                value={dishForm.imageUrl}
                onChange={(url) =>
                  setDishForm((f) => ({ ...f, imageUrl: url }))
                }
                category="dishes"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Dish Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={dishForm.name}
                    onChange={(e) =>
                      setDishForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="Garden Grain Thali"
                    className="w-full h-10 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={dishForm.category}
                    onChange={(e) =>
                      setDishForm((f) => ({ ...f, category: e.target.value }))
                    }
                    placeholder="Bowls & Thali"
                    className="w-full h-10 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Pre-Order ₹
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={dishForm.price}
                    onChange={(e) =>
                      setDishForm((f) => ({ ...f, price: e.target.value }))
                    }
                    className="w-full h-10 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Counter ₹
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={dishForm.counterPrice}
                    onChange={(e) =>
                      setDishForm((f) => ({ ...f, counterPrice: e.target.value }))
                    }
                    className="w-full h-10 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Pre-Order Quota
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={dishForm.preorderQuota}
                    onChange={(e) =>
                      setDishForm((f) => ({ ...f, preorderQuota: e.target.value }))
                    }
                    className="w-full h-10 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={dishForm.unit}
                    onChange={(e) =>
                      setDishForm((f) => ({ ...f, unit: e.target.value }))
                    }
                    placeholder="plate"
                    className="w-full h-10 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Artwork Style
                  </label>
                  <select
                    value={dishForm.artwork}
                    onChange={(e) =>
                      setDishForm((f) => ({ ...f, artwork: e.target.value }))
                    }
                    className="w-full h-10 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  >
                    {ARTWORKS.map((art) => (
                      <option key={art.id} value={art.id}>
                        {art.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Card Accent Color
                  </label>
                  <div className="flex items-center gap-2 h-10">
                    {CARD_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setDishForm((f) => ({ ...f, cardBg: hex }))}
                        style={{ backgroundColor: hex }}
                        className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                          dishForm.cardBg === hex
                            ? "ring-2 ring-white scale-110"
                            : "opacity-70 hover:opacity-100"
                        }`}
                        aria-label={`Color ${hex}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                  Portion Sizes Enabled
                </label>
                <div className="flex flex-wrap gap-2">
                  {ALL_PORTIONS.map((portion) => {
                    const active = dishForm.portions.includes(portion);
                    return (
                      <button
                        key={portion}
                        type="button"
                        onClick={() => togglePortion(portion)}
                        className={`h-8 px-4 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                          active
                            ? "bg-[#F97316] text-[#0F0D0B]"
                            : "bg-[#120F0D] text-[#B8AFA6]"
                        }`}
                      >
                        {portion}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Dietary Tag
                  </label>
                  <input
                    type="text"
                    value={dishForm.dietaryTag}
                    onChange={(e) =>
                      setDishForm((f) => ({ ...f, dietaryTag: e.target.value }))
                    }
                    className="w-full h-10 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Badge Tag
                  </label>
                  <input
                    type="text"
                    value={dishForm.prepTag}
                    onChange={(e) =>
                      setDishForm((f) => ({ ...f, prepTag: e.target.value }))
                    }
                    className="w-full h-10 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Calories
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={dishForm.calories}
                    onChange={(e) =>
                      setDishForm((f) => ({ ...f, calories: e.target.value }))
                    }
                    className="w-full h-10 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                  Short Subtitle
                </label>
                <input
                  type="text"
                  value={dishForm.subtitle}
                  onChange={(e) =>
                    setDishForm((f) => ({ ...f, subtitle: e.target.value }))
                  }
                  className="w-full h-10 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={dishForm.description}
                  onChange={(e) =>
                    setDishForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Ingredients and preparation details..."
                  className="w-full rounded-2xl bg-[#120F0D] border border-[#F97316]/25 p-3 text-sm text-[#FAF6F0]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#FAF6F0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={dishForm.orderableInAdvance}
                  onChange={(e) =>
                    setDishForm((f) => ({
                      ...f,
                      orderableInAdvance: e.target.checked,
                    }))
                  }
                  className="rounded accent-[#F97316]"
                />
                <span>Available for student/faculty advance pre-order</span>
              </label>

              <button
                type="submit"
                disabled={savingDish}
                className="w-full h-12 rounded-full bg-white text-[#0F0D0B] font-bold text-sm hover:bg-[#FDE68A] disabled:opacity-60 cursor-pointer"
              >
                {savingDish
                  ? "Saving Dish..."
                  : dishModalTarget.editingItem
                  ? "Save Dish Changes"
                  : "Add Dish to Menu"}
              </button>
            </form>
          </div>
        )}

        {/* Add Pickup Slot Modal */}
        {slotModalMenu && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <form
              onSubmit={handleAddSlot}
              className="w-full max-w-md rounded-[2rem] bg-[#1C1814] border border-[#F97316]/30 p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
                    {slotModalMenu.title} ({slotModalMenu.date})
                  </p>
                  <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
                    Add Pickup Window
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSlotModalMenu(null)}
                  className="w-9 h-9 rounded-full bg-[#120F0D] flex items-center justify-center text-[#FAF6F0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Start Time
                  </label>
                  <input
                    type="text"
                    value={slotStart}
                    onChange={(e) => setSlotStart(e.target.value)}
                    placeholder="12:15 PM"
                    required
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    End Time
                  </label>
                  <input
                    type="text"
                    value={slotEnd}
                    onChange={(e) => setSlotEnd(e.target.value)}
                    placeholder="12:30 PM"
                    required
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Counter
                  </label>
                  <input
                    type="text"
                    value={slotCounter}
                    onChange={(e) => setSlotCounter(e.target.value)}
                    placeholder="Counter A"
                    required
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Capacity
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={slotCapacity}
                    onChange={(e) => setSlotCapacity(e.target.value)}
                    required
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSlot}
                className="w-full h-12 rounded-full bg-white text-[#0F0D0B] font-bold text-sm hover:bg-[#FDE68A] disabled:opacity-60 cursor-pointer"
              >
                {savingSlot ? "Adding..." : "Add Pickup Window"}
              </button>
            </form>
          </div>
        )}

        {/* Fixed Weekly / Monthly Menu Scheduler Modal */}
        {showSchedule && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
            <form
              onSubmit={handleScheduleSubmit}
              className="w-full max-w-lg rounded-[2rem] bg-[#1C1814] border border-[#F97316]/30 p-6 space-y-4 my-auto shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#F97316]">
                    Recurring Fixed Menu
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
                    Schedule Week / Month Menus
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSchedule(false)}
                  className="w-9 h-9 rounded-full bg-[#120F0D] flex items-center justify-center text-[#FAF6F0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Cadence Switch */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-[#120F0D] border border-[#F97316]/20">
                {(
                  [
                    { id: "week", label: "Week (7 Days)" },
                    { id: "month", label: "Month (30 Days)" },
                    { id: "custom", label: "Custom Days" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setSchedMode(mode.id)}
                    className={`h-9 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      schedMode === mode.id
                        ? "bg-[#FDE68A] text-[#0F0D0B]"
                        : "text-[#B8AFA6] hover:text-[#FAF6F0]"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Menu Title
                  </label>
                  <input
                    type="text"
                    value={schedTitle}
                    onChange={(e) => setSchedTitle(e.target.value)}
                    placeholder="Fixed Harvest Lunch"
                    required
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3.5 text-sm text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Meal Period
                  </label>
                  <select
                    value={schedMealType}
                    onChange={(e) =>
                      setSchedMealType(e.target.value as MealPeriod)
                    }
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0]"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="snacks">Snacks</option>
                    <option value="dinner">Dinner</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={schedStartDate}
                    min={todayIso || undefined}
                    onChange={(e) => setSchedStartDate(e.target.value)}
                    required
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-xs text-[#FAF6F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Opens At
                  </label>
                  <input
                    type="text"
                    value={schedOpenTime}
                    onChange={(e) => setSchedOpenTime(e.target.value)}
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-xs text-[#FAF6F0]"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    {schedMode === "custom" ? "Days / Cutoff" : "Cutoff Time"}
                  </label>
                  {schedMode === "custom" ? (
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={schedDays}
                        onChange={(e) => setSchedDays(e.target.value)}
                        className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-2.5 text-xs text-[#FAF6F0]"
                      />
                      <input
                        type="text"
                        value={schedCloseTime}
                        onChange={(e) => setSchedCloseTime(e.target.value)}
                        className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-2.5 text-xs text-[#FAF6F0]"
                      />
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={schedCloseTime}
                      onChange={(e) => setSchedCloseTime(e.target.value)}
                      className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-xs text-[#FAF6F0]"
                    />
                  )}
                </div>
              </div>

              {/* Active Weekdays */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#B8AFA6]">
                    Repeat On Weekdays
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSchedWeekdays([0, 1, 2, 3, 4])}
                      className="px-2 py-0.5 rounded-full bg-[#120F0D] text-[#FDE68A] text-[10px] font-bold cursor-pointer"
                    >
                      Mon–Fri
                    </button>
                    <button
                      type="button"
                      onClick={() => setSchedWeekdays([0, 1, 2, 3, 4, 5])}
                      className="px-2 py-0.5 rounded-full bg-[#120F0D] text-[#FDE68A] text-[10px] font-bold cursor-pointer"
                    >
                      Mon–Sat
                    </button>
                    <button
                      type="button"
                      onClick={() => setSchedWeekdays([0, 1, 2, 3, 4, 5, 6])}
                      className="px-2 py-0.5 rounded-full bg-[#120F0D] text-[#B8AFA6] text-[10px] font-bold cursor-pointer"
                    >
                      All
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                    (lbl, idx) => {
                      const active = schedWeekdays.includes(idx);
                      return (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => toggleSchedWeekday(idx)}
                          className={`h-9 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                            active
                              ? "bg-[#F97316] text-[#0F0D0B]"
                              : "bg-[#120F0D] text-[#78716C]"
                          }`}
                        >
                          {lbl}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                  Clone Fixed Dishes &amp; Slots From
                </label>
                <select
                  value={schedSourceId}
                  onChange={(e) => setSchedSourceId(e.target.value)}
                  className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-xs text-[#FAF6F0]"
                >
                  <option value="">
                    Latest {schedMealType} menu (automatic)
                  </option>
                  {menus
                    .filter((x) => x.items.length > 0)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.title} • {x.date} ({x.items.length} dishes)
                      </option>
                    ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#FAF6F0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={schedSkipExisting}
                  onChange={(e) => setSchedSkipExisting(e.target.checked)}
                  className="rounded accent-[#F97316]"
                />
                <span>Skip dates that already have a {schedMealType} menu</span>
              </label>

              <button
                type="submit"
                disabled={savingSchedule}
                className="w-full h-12 rounded-full bg-white text-[#0F0D0B] font-bold text-sm hover:bg-[#FDE68A] disabled:opacity-60 cursor-pointer shadow-xl"
              >
                {savingSchedule
                  ? "Publishing Schedule..."
                  : `Publish ${
                      schedMode === "week"
                        ? "Weekly"
                        : schedMode === "month"
                        ? "Monthly"
                        : `${schedDays}-Day`
                    } Fixed Menu`}
              </button>
            </form>
          </div>
        )}
      </div>
    </KitchenShell>
  );
}
