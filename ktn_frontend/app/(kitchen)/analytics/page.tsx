"use client";

import React from "react";
import {
 BarChart3,
 MessageSquareHeart,
 Star,
 TrendingDown,
 UserX,
 Utensils,
} from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import { getTotalPreorders, useKitchenStore } from "@/lib/kitchen-store";

export default function AnalyticsPage() {
 const {
 production,
 wasteRecords,
 feedback,
 wasteTrend,
 analyticsDemand,
 analyticsOperations,
 analyticsWaste,
 } = useKitchenStore();

 const trendSeries =
 analyticsWaste && analyticsWaste.trend.length > 0
 ? analyticsWaste.trend
 : wasteTrend;

 // Last 7 days from /api/v1/analytics/waste or /waste-trend
 const maxTrendWasted = Math.max(1, ...trendSeries.map((r) => r.wasted));
 const firstWasted = trendSeries[0]?.wasted ?? 0;
 const lastWasted = trendSeries[trendSeries.length - 1]?.wasted ?? 0;
 const trendChangePct =
 firstWasted > 0
 ? Math.round(((lastWasted - firstWasted) / firstWasted) * 100)
 : null;

 const fallbackPreorders = production.reduce(
 (s, p) => s + getTotalPreorders(p),
 0
 );
 const fallbackPrepared = production.reduce(
 (s, p) => s + p.actualPreparedQty,
 0
 );
 const fallbackPreServed = production.reduce(
 (s, p) => s + p.servedPreorder,
 0
 );
 const fallbackCounterServed = production.reduce(
 (s, p) => s + p.servedCounter,
 0
 );
 const fallbackWasted = production.reduce((s, p) => s + p.wastedQty, 0);
 const fallbackRedistributed = production.reduce(
 (s, p) => s + p.redistributedQty,
 0
 );

 const totalPreorders =
 analyticsOperations?.preordered_units ?? fallbackPreorders;
 const totalPreServed =
 analyticsOperations?.collected_units ?? fallbackPreServed;
 const totalPrepared =
 analyticsOperations?.prepared_units ?? fallbackPrepared;
 const totalServed =
 analyticsOperations?.served_units ??
 fallbackPreServed + fallbackCounterServed;
 const totalCounterUnits =
 analyticsDemand?.counter_units ?? fallbackCounterServed;
 const totalWasted =
 analyticsWaste?.total_wasted ??
 analyticsOperations?.wasted_units ??
 fallbackWasted;
 const totalRedistributed =
 analyticsOperations?.redistributed_units ?? fallbackRedistributed;

 const collectionRate = Math.round(
 analyticsOperations?.collection_rate_pct ??
 (totalPreorders > 0 ? (totalPreServed / totalPreorders) * 100 : 0)
 );
 const counterShare = Math.round(
 analyticsDemand?.counter_share_pct ??
 (totalServed > 0 ? (totalCounterUnits / totalServed) * 100 : 0)
 );
 const preparedVsServedPct = Math.round(
 analyticsOperations?.prepared_vs_served_pct ??
 (totalPrepared > 0 ? (totalServed / totalPrepared) * 100 : 0)
 );

 const reasonEntries: { reason: string; quantity: number }[] =
 analyticsWaste && analyticsWaste.by_reason.length > 0
 ? analyticsWaste.by_reason
 : Object.entries(
 wasteRecords.reduce<Record<string, number>>((acc, w) => {
 acc[w.reason] = (acc[w.reason] ?? 0) + w.quantity;
 return acc;
 }, {})
 ).map(([reason, quantity]) => ({ reason, quantity }));

 const reasonTotal = reasonEntries.reduce((s, r) => s + r.quantity, 0);
 const mealEntries = analyticsWaste?.by_meal ?? [];
 const mealTotal = mealEntries.reduce((s, m) => s + m.quantity, 0);
 const topWastedItems = analyticsWaste?.by_item ?? [];

 return (
 <KitchenShell>
 <div className="space-y-6">
 <div>
 <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F97316]">
 <BarChart3 className="w-3.5 h-3.5" />
 Operational Efficiency &amp; Analytics
 </span>
 <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink mt-0.5">
 Demand, Waste &amp; Feedback Insights
 </h2>
 </div>

 {/* Operations Efficiency KPI Cards */}
 <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
 <div className="rounded-3xl bg-card border border-line text-ink p-5 ">
 <p className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
 Pre-Order Collection
 </p>
 <p className="font-display text-4xl font-bold mt-2">
 {collectionRate}%
 </p>
 <p className="text-xs font-medium text-muted-ink mt-1">
 {totalPreServed} collected of {totalPreorders} pre-ordered
 </p>
 </div>

 <div className="rounded-3xl bg-card border border-[#F97316]/40 text-ink p-5 ">
 <p className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
 Counter vs Pre-Order
 </p>
 <p className="font-display text-4xl font-bold mt-2">
 {counterShare}% / {100 - counterShare}%
 </p>
 <p className="text-xs font-medium text-muted-ink mt-1">
 {totalCounterUnits} walk-in •{" "}
 {Math.round(analyticsDemand?.no_show_rate_pct ?? 0)}% no-show
 </p>
 </div>

 <div className="rounded-3xl bg-card border border-line p-5 ">
 <p className="text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
 Prepared vs Served
 </p>
 <p className="font-display text-4xl font-bold text-ink mt-2">
 {preparedVsServedPct}%
 </p>
 <p className="text-xs text-muted-ink mt-1">
 {totalServed} served of {totalPrepared} prepared
 </p>
 </div>

 <div className="rounded-3xl bg-card border border-[#F43F5E]/25 p-5 ">
 <p className="text-[11px] font-bold uppercase tracking-wider text-[#F43F5E]">
 Wasted vs Redistributed
 </p>
 <p className="font-display text-4xl font-bold text-ink mt-2">
 {totalWasted} / {totalRedistributed}
 </p>
 <p className="text-xs text-muted-ink mt-1">
 {analyticsOperations
 ? `${Math.round(analyticsOperations.served_vs_wasted_pct)}% waste ratio vs served`
 : "Units reconciled from remaining food"}
 </p>
 </div>
 </div>

 {/* Charts Row */}
 <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
 {/* Weekly Waste Reduction Trend Chart */}
 <div className="lg:col-span-7 rounded-[2rem] bg-card border border-line p-5 sm:p-6 space-y-5 ">
 <div className="flex items-center justify-between gap-2">
 <div>
 <h3 className="font-display text-2xl font-bold text-ink">
 7-Day Waste Trend
 </h3>
 <p className="text-xs text-muted-ink">
 Wasted units per day, from recorded waste logs
 </p>
 </div>
 <span className="inline-flex items-center gap-1 rounded-full bg-[#F97316]/15 text-[#F97316] px-3 py-1 text-xs font-bold">
 <TrendingDown className="w-3.5 h-3.5 text-[#F97316]" />
 {trendChangePct === null
 ? "No baseline yet"
 : `${trendChangePct > 0 ? "+" : ""}${trendChangePct}% vs ${trendSeries[0]?.day}`}
 </span>
 </div>

 <div className="grid grid-cols-7 gap-3 items-end h-52 pt-4">
 {trendSeries.map((row, idx) => {
 const heightPct = Math.round(
 (row.wasted / maxTrendWasted) * 100
 );
 return (
 <div
 key={`${row.day}-${idx}`}
 className="flex flex-col items-center gap-2 h-full justify-end"
 >
 <span className="text-xs font-bold text-[#F97316]">
 {row.wasted}
 </span>
 <div className="w-full max-w-[44px] h-36 rounded-2xl bg-elevated border border-line p-1 flex items-end">
 <div
 className="w-full rounded-xl bg-[#F97316] transition-all"
 style={{ height: `${heightPct}%` }}
 />
 </div>
 <span className="text-xs font-semibold text-muted-ink">
 {row.day}
 </span>
 </div>
 );
 })}
 </div>
 </div>

 {/* Waste by Reason Breakdown */}
 <div className="lg:col-span-5 rounded-[2rem] bg-card border border-line p-5 sm:p-6 space-y-4 ">
 <div>
 <h3 className="font-display text-2xl font-bold text-ink">
 Waste by Reason
 </h3>
 <p className="text-xs text-muted-ink">
 Root causes logged by kitchen staff
 </p>
 </div>

 <div className="space-y-3.5 pt-2">
 {reasonEntries.length === 0 ? (
 <p className="text-xs text-muted-ink">
 No waste incidents logged yet.
 </p>
 ) : (
 reasonEntries.map(({ reason, quantity }) => {
 const pct =
 reasonTotal > 0
 ? Math.min(100, Math.round((quantity / reasonTotal) * 100))
 : 0;
 return (
 <div key={reason} className="space-y-1.5">
 <div className="flex justify-between text-xs">
 <span className="font-semibold text-ink capitalize">
 {reason.replaceAll("_", " ")}
 </span>
 <span className="font-mono text-[#F43F5E] font-bold">
 {quantity} units ({pct}%)
 </span>
 </div>
 <div className="h-2.5 rounded-full bg-elevated overflow-hidden">
 <div
 className="h-full rounded-full bg-[#F43F5E]"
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

 {/* Meal Period, Top Wasted Items & No-Show Breakdown */}
 <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
 <div className="lg:col-span-5 rounded-[2rem] bg-card border border-line p-5 sm:p-6 space-y-4 ">
 <div className="flex items-center gap-2.5">
 <Utensils className="w-4 h-4 text-[#F97316]" />
 <div>
 <h3 className="font-display text-2xl font-bold text-ink">
 Waste by Meal Period
 </h3>
 <p className="text-xs text-muted-ink">
 Surplus attribution across daily services
 </p>
 </div>
 </div>

 {mealEntries.length === 0 ? (
 <p className="text-xs text-muted-ink">
 No meal-period waste recorded yet.
 </p>
 ) : (
 <div className="space-y-3 pt-1">
 {mealEntries.map((m) => {
 const pct =
 mealTotal > 0 ? Math.round((m.quantity / mealTotal) * 100) : 0;
 return (
 <div key={m.meal_period} className="space-y-1.5">
 <div className="flex justify-between text-xs">
 <span className="font-semibold text-ink capitalize">
 {m.meal_period}
 </span>
 <span className="font-mono text-[#F97316] font-bold">
 {m.quantity} units ({pct}%)
 </span>
 </div>
 <div className="h-2 rounded-full bg-elevated overflow-hidden">
 <div
 className="h-full rounded-full bg-[#F97316]"
 style={{ width: `${pct}%` }}
 />
 </div>
 </div>
 );
 })}
 </div>
 )}
 </div>

 <div className="lg:col-span-7 rounded-[2rem] bg-card border border-line p-5 sm:p-6 space-y-4 ">
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
 <div>
 <h3 className="font-display text-2xl font-bold text-ink">
 Most Wasted Items &amp; No-Show Rate
 </h3>
 <p className="text-xs text-muted-ink">
 Use top surplus dishes to calibrate tomorrow&apos;s batch sizes
 </p>
 </div>
 <span className="inline-flex items-center gap-1.5 rounded-full bg-elevated border border-[#F43F5E]/25 px-3 py-1 text-xs font-bold text-[#F43F5E] self-start">
 <UserX className="w-3.5 h-3.5" />
 {analyticsDemand?.no_show_count ?? 0} no-shows /{" "}
 {analyticsDemand?.total_bookings ?? 0} bookings
 </span>
 </div>

 {topWastedItems.length === 0 ? (
 <p className="text-xs text-muted-ink">
 No item-level waste logs yet.
 </p>
 ) : (
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 {topWastedItems.slice(0, 6).map((item) => (
 <div
 key={item.item_name}
 className="rounded-2xl bg-elevated border border-line p-3.5 flex items-center justify-between gap-3"
 >
 <span className="text-xs font-semibold text-ink truncate">
 {item.item_name}
 </span>
 <span className="font-mono text-xs font-bold text-[#F43F5E] shrink-0">
 {item.quantity} {item.unit}
 </span>
 </div>
 ))}
 </div>
 )}
 </div>
 </div>

 {/* Aggregated Student & Faculty Feedback */}
 <div className="rounded-[2rem] bg-card border border-line p-5 sm:p-6 space-y-4 ">
 <div className="flex items-center gap-2.5">
 <MessageSquareHeart className="w-5 h-5 text-[#F97316]" />
 <div>
 <h3 className="font-display text-2xl font-bold text-ink">
 Recent Meal &amp; Portion Feedback
 </h3>
 <p className="text-xs text-muted-ink">
 Student &amp; faculty reviews tied to collected bookings
 </p>
 </div>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 {feedback.map((fb) => (
 <div
 key={fb.id}
 className="rounded-3xl bg-elevated border border-line p-4 space-y-2.5"
 >
 <div className="flex items-center justify-between">
 <span className="text-xs font-bold text-[#F97316]">
 {fb.itemName}
 </span>
 <span className="inline-flex items-center gap-1 rounded-full bg-elevated px-2.5 py-0.5 text-[11px] font-bold text-[#F97316]">
 <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
 {fb.rating}/5
 </span>
 </div>
 <p className="text-xs text-ink leading-relaxed">
 &ldquo;{fb.comment}&rdquo;
 </p>
 <div className="flex items-center justify-between text-[11px] text-muted-ink pt-1 border-t border-line">
 <span className="capitalize">
 {fb.userName} ({fb.userRole})
 </span>
 <span className="font-semibold text-[#F97316]">
 {fb.portionFit}
 </span>
 </div>
 </div>
 ))}
 </div>
 </div>
 </div>
 </KitchenShell>
 );
}
