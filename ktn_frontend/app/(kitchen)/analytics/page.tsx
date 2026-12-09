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
  const totalWasted = analyticsWaste?.total_wasted ?? analyticsOperations?.wasted_units ?? fallbackWasted;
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
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#90A955]">
            <BarChart3 className="w-3.5 h-3.5" />
            Operational Efficiency &amp; Analytics
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-0.5">
            Demand, Waste &amp; Feedback Insights
          </h2>
        </div>

        {/* Operations Efficiency KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-3xl bg-[#E9F4A3] text-[#132613] p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#233F21]">
              Pre-Order Collection
            </p>
            <p className="font-display text-4xl font-bold mt-2">
              {collectionRate}%
            </p>
            <p className="text-xs font-medium text-[#233F21]/80 mt-1">
              {totalPreServed} collected of {totalPreorders} pre-ordered
            </p>
          </div>

          <div className="rounded-3xl bg-[#C9D89D] text-[#132613] p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#233F21]">
              Counter vs Pre-Order
            </p>
            <p className="font-display text-4xl font-bold mt-2">
              {counterShare}% / {100 - counterShare}%
            </p>
            <p className="text-xs font-medium text-[#233F21]/80 mt-1">
              {totalCounterUnits} walk-in •{" "}
              {Math.round(analyticsDemand?.no_show_rate_pct ?? 0)}% no-show
            </p>
          </div>

          <div className="rounded-3xl bg-[#162A17] border border-[#90A955]/25 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#90A955]">
              Prepared vs Served
            </p>
            <p className="font-display text-4xl font-bold text-white mt-2">
              {preparedVsServedPct}%
            </p>
            <p className="text-xs text-[#9CB092] mt-1">
              {totalServed} served of {totalPrepared} prepared
            </p>
          </div>

          <div className="rounded-3xl bg-[#162A17] border border-[#90A955]/25 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#E87A64]">
              Wasted vs Redistributed
            </p>
            <p className="font-display text-4xl font-bold text-white mt-2">
              {totalWasted} / {totalRedistributed}
            </p>
            <p className="text-xs text-[#9CB092] mt-1">
              {analyticsOperations
                ? `${Math.round(analyticsOperations.served_vs_wasted_pct)}% waste ratio vs served`
                : "Units reconciled from remaining food"}
            </p>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Weekly Waste Reduction Trend Chart */}
          <div className="lg:col-span-7 rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-2xl font-bold text-white">
                  7-Day Waste Trend
                </h3>
                <p className="text-xs text-[#9CB092]">
                  Wasted units per day, from recorded waste logs
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#90A955]/20 text-[#E9F4A3] px-3 py-1 text-xs font-bold">
                <TrendingDown className="w-3.5 h-3.5" />
                {trendChangePct === null
                  ? "No baseline yet"
                  : `${trendChangePct > 0 ? "+" : ""}${trendChangePct}% vs ${trendSeries[0]?.day}`}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-3 items-end h-52 pt-4">
              {trendSeries.map((row, idx) => {
                const heightPct = Math.round((row.wasted / maxTrendWasted) * 100);
                return (
                  <div
                    key={`${row.day}-${idx}`}
                    className="flex flex-col items-center gap-2 h-full justify-end"
                  >
                    <span className="text-xs font-bold text-[#E9F4A3]">
                      {row.wasted}
                    </span>
                    <div className="w-full max-w-[44px] h-36 rounded-2xl bg-[#0D1B0E] p-1 flex items-end">
                      <div
                        className="w-full rounded-xl bg-gradient-to-t from-[#4C762D] via-[#90A955] to-[#E9F4A3] transition-all"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-[#9CB092]">
                      {row.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Waste by Reason Breakdown */}
          <div className="lg:col-span-5 rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="font-display text-2xl font-bold text-white">
                Waste by Reason
              </h3>
              <p className="text-xs text-[#9CB092]">
                Root causes logged by kitchen staff
              </p>
            </div>

            <div className="space-y-3.5 pt-2">
              {reasonEntries.length === 0 ? (
                <p className="text-xs text-[#9CB092]">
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
                        <span className="font-semibold text-white capitalize">
                          {reason.replaceAll("_", " ")}
                        </span>
                        <span className="font-mono text-[#E87A64] font-bold">
                          {quantity} units ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#0D1B0E] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#E87A64]"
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
          <div className="lg:col-span-5 rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Utensils className="w-4 h-4 text-[#90A955]" />
              <div>
                <h3 className="font-display text-2xl font-bold text-white">
                  Waste by Meal Period
                </h3>
                <p className="text-xs text-[#9CB092]">
                  Surplus attribution across daily services
                </p>
              </div>
            </div>

            {mealEntries.length === 0 ? (
              <p className="text-xs text-[#9CB092]">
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
                        <span className="font-semibold text-white capitalize">
                          {m.meal_period}
                        </span>
                        <span className="font-mono text-[#E9F4A3] font-bold">
                          {m.quantity} units ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#0D1B0E] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#90A955]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-2xl font-bold text-white">
                  Most Wasted Items &amp; No-Show Rate
                </h3>
                <p className="text-xs text-[#9CB092]">
                  Use top surplus dishes to calibrate tomorrow&apos;s batch sizes
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D1B0E] border border-[#90A955]/20 px-3 py-1 text-xs font-bold text-[#E87A64] self-start">
                <UserX className="w-3.5 h-3.5" />
                {analyticsDemand?.no_show_count ?? 0} no-shows /{" "}
                {analyticsDemand?.total_bookings ?? 0} bookings
              </span>
            </div>

            {topWastedItems.length === 0 ? (
              <p className="text-xs text-[#9CB092]">
                No item-level waste logs yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {topWastedItems.slice(0, 6).map((item) => (
                  <div
                    key={item.item_name}
                    className="rounded-2xl bg-[#0D1B0E] border border-[#90A955]/15 p-3.5 flex items-center justify-between gap-3"
                  >
                    <span className="text-xs font-semibold text-white truncate">
                      {item.item_name}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#E87A64] shrink-0">
                      {item.quantity} {item.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Aggregated Student & Faculty Feedback */}
        <div className="rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <MessageSquareHeart className="w-5 h-5 text-[#90A955]" />
            <div>
              <h3 className="font-display text-2xl font-bold text-white">
                Recent Meal &amp; Portion Feedback
              </h3>
              <p className="text-xs text-[#9CB092]">
                Student &amp; faculty reviews tied to collected bookings
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {feedback.map((fb) => (
              <div
                key={fb.id}
                className="rounded-3xl bg-[#0D1B0E] border border-[#90A955]/15 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#90A955]">
                    {fb.itemName}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#233F21] px-2.5 py-0.5 text-[11px] font-bold text-[#E9F4A3]">
                    <Star className="w-3 h-3 fill-[#E9F4A3]" />
                    {fb.rating}/5
                  </span>
                </div>
                <p className="text-xs text-[#D6E2CF] leading-relaxed">
                  &ldquo;{fb.comment}&rdquo;
                </p>
                <div className="flex items-center justify-between text-[11px] text-[#9CB092] pt-1 border-t border-[#90A955]/10">
                  <span className="capitalize">
                    {fb.userName} ({fb.userRole})
                  </span>
                  <span className="font-semibold text-[#E9F4A3]">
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
