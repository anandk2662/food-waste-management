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
 badgeBg: "bg-cta text-cta-ink",
 },
 {
 id: "lunch",
 label: "Lunch Bowls",
 icon: Flame,
 badgeBg: "bg-accent text-accent-ink",
 },
 {
 id: "snacks",
 label: "Hot & Cold Brews",
 icon: Coffee,
 badgeBg: "bg-cta text-cta-ink",
 },
 {
 id: "dinner",
 label: "Dinner",
 icon: Sun,
 badgeBg: "bg-elevated border border-line text-ink",
 },
 {
 id: "breakfast",
 label: "Breakfast",
 icon: Sparkles,
 badgeBg: "bg-elevated border border-line text-ink",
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
 <div className="flex items-center gap-2 rounded-full bg-card border border-line p-1.5 pl-4 ">
 <Search className="w-4 h-4 text-muted-ink shrink-0" />
 <input
 type="text"
 value={searchQuery}
 onChange={(e) => setSearchQuery(e.target.value)}
 placeholder="Search thali, wraps, coffee..."
 className="flex-1 bg-transparent text-sm text-ink placeholder:text-subtle-ink focus:outline-none min-w-0"
 />
 <button
 type="button"
 onClick={() => setSmartPickOnly((prev) => !prev)}
 className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
 smartPickOnly
 ? "bg-accent text-accent-ink shadow"
 : "bg-cta text-cta-ink hover:opacity-90"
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
 <SpotlightSurface className="rounded-3xl bg-card border border-line-strong p-4 hover:border-[#F59E0B]/65 transition-all ">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-3">
 <div className="w-11 h-11 rounded-2xl bg-cta text-cta-ink flex items-center justify-center shrink-0">
 <QrCode className="w-6 h-6" />
 </div>
 <div>
 <div className="flex items-center gap-2">
 <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent text-accent-ink">
 <span className="w-1.5 h-1.5 rounded-full bg-canvas animate-pulse" />
 {activeBooking.status}
 </span>
 <span className="text-xs font-mono text-accent font-semibold">
 {activeBooking.tokenCode}
 </span>
 </div>
 <p className="font-display text-lg font-bold text-ink leading-tight mt-0.5">
 {activeBooking.itemName} ({activeBooking.portion})
 </p>
 </div>
 </div>

 <div className="flex items-center gap-3 text-xs">
 <div className="text-right">
 <p className="text-ink font-semibold">
 {activeBooking.pickupSlotLabel}
 </p>
 <p className="text-muted-ink">
 {activeBooking.counter} • Est.{" "}
 {activeBooking.estWaitMins ?? 2}m wait
 </p>
 </div>
 <span className="px-3.5 py-2 rounded-full bg-cta text-cta-ink font-bold text-xs shadow">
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
 <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
 {surplusItems.length > 0
 ? "Flash Surplus Rescue"
 : "Pre-Order & Skip Queues"}
 </h2>
 {isLiveBackend && (
 <span className="px-2 py-0.5 rounded-full bg-accent-soft text-accent text-[10px] font-bold uppercase">
 Live
 </span>
 )}
 </div>
 {featuredMenu && (
 <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
 <Clock className="w-3.5 h-3.5 text-accent" />
 {featuredMenu.cutoffRemaining}
 </span>
 )}
 </div>

 <div className="rounded-[1.6rem] sm:rounded-[1.85rem] bg-card border border-line-strong text-ink p-4 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
 <div className="flex-1 min-w-0 space-y-2.5 sm:space-y-3">
 <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-accent">
 {surplusItems.length > 0 ? (
 <>
 <Tag className="w-3 h-3 text-accent" />
 {spotlightItem?.surplusDiscountPct}% Rescue Discount
 </>
 ) : (
 `${featuredMenu?.title ?? "Midday Harvest"} • Express Pickup`
 )}
 </span>
 <h3 className="font-display text-2xl sm:text-4xl font-bold leading-[1.06] tracking-tight text-ink">
 {surplusItems.length > 0 && spotlightItem
 ? `Rescue ${spotlightItem.name} at ₹${getPortionPrice(
 spotlightItem.price,
 "Regular",
 spotlightItem.surplusDiscountPct
 )} before counter closes`
 : "Reserve your hot campus meal with zero queue wait"}
 </h3>
 <div className="pt-1 flex flex-wrap items-center gap-2 sm:gap-2.5">
 {spotlightItem && (
 <button
 type="button"
 onClick={() => setSelectedItem(spotlightItem)}
 className="rounded-full bg-cta text-cta-ink px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer"
 >
 Pre-Order Now
 </button>
 )}
 <Link
 href="/menu"
 className="rounded-full bg-elevated border border-line text-ink px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs font-bold hover:bg-hover transition-colors"
 >
 Today&apos;s Menu →
 </Link>
 </div>
 </div>

 <div className="flex justify-center sm:justify-end shrink-0">
 <DishArtwork
 artwork={spotlightItem?.artwork ?? "thali"}
 imageUrl={featuredMenu?.imageUrl || spotlightItem?.imageUrl}
 alt={spotlightItem?.name ?? "Featured campus meal"}
 className="w-28 h-28 sm:w-44 sm:h-44"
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
 ? "bg-elevated border-accent text-ink "
 : "bg-card border-line text-muted-ink hover:text-ink"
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
 <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
 Available Right Now
 </h2>
 <p className="text-xs text-muted-ink">
 Tap any dish to pick portion size, pickup slot &amp; pre-pay
 </p>
 </div>
 <Link
 href="/menu"
 className="text-xs font-semibold text-accent hover:text-accent"
 >
 See all →
 </Link>
 </div>

 {filteredItems.length === 0 ? (
 <div className="rounded-[1.75rem] bg-card border border-line p-8 text-center space-y-2">
 <p className="font-display text-xl font-bold text-ink">
 No available meals match your filter
 </p>
 <p className="text-xs text-muted-ink">
 Sold-out or unavailable items are hidden automatically.
 </p>
 </div>
 ) : (
 <StaggerGrid className="grid grid-cols-1 min-[390px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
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
 className="group relative rounded-[1.4rem] sm:rounded-[1.6rem] p-3 sm:p-4 bg-card text-ink flex flex-col justify-between min-h-[214px] sm:min-h-[268px] cursor-pointer transition-colors hover:border-line-strong border border-line"
 >
 <div>
 <h3 className="font-display text-base sm:text-xl font-bold leading-tight text-ink line-clamp-1">
 {item.name}
 </h3>
 <div className="mt-1.5 flex items-center justify-between gap-1">
 <span className="inline-flex items-center gap-1 rounded-full bg-elevated border border-line px-2.5 py-0.5 text-[11px] font-bold text-ink">
 <Star className="w-3 h-3 fill-accent text-accent" />
 {item.rating}
 </span>
 <span className="text-[10px] font-bold uppercase tracking-wide text-accent">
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
 className="w-20 h-20 sm:w-28 sm:h-28 group-hover:scale-105 transition-transform"
 />
 </div>

 <div className="rounded-full bg-card text-ink pl-3.5 pr-1 py-1 flex items-center justify-between ">
 <div className="flex items-baseline gap-1.5">
 <span className="font-display text-base sm:text-lg font-bold text-accent">
 ₹{discounted}
 </span>
 {item.surplusDiscountPct > 0 && (
 <span className="text-[10px] text-muted-ink line-through">
 ₹{item.price}
 </span>
 )}
 </div>
 <span className="w-8 h-8 rounded-full bg-cta text-cta-ink flex items-center justify-center group-hover:opacity-90 transition-colors">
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
