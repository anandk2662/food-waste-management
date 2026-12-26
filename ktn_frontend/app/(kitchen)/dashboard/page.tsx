"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  QrCode,
  Recycle,
  Search,
  ShoppingCart,
  TrendingDown,
  Utensils,
} from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import { FadeInView, SpotlightSurface } from "@/components/motion-primitives";
import {
  getRemainingQty,
  getTotalPreorders,
  useKitchenStore,
} from "@/lib/kitchen-store";
import { parseTokenInput } from "@/lib/token-input";

export default function KitchenDashboardPage() {
  const {
    production,
    tokens,
    counterOrders,
    wasteRecords,
    redistributionRecords,
    updateTokenStatus,
    advanceCounterOrder,
  } = useKitchenStore();

  const [tokenQuery, setTokenQuery] = useState("");

  const totalPreorders = production.reduce(
    (sum, p) => sum + getTotalPreorders(p),
    0
  );
  const totalPrepared = production.reduce(
    (sum, p) => sum + p.actualPreparedQty,
    0
  );
  const totalRemaining = production.reduce(
    (sum, p) => sum + getRemainingQty(p),
    0
  );
  const totalServed = production.reduce(
    (sum, p) => sum + p.servedPreorder + p.servedCounter,
    0
  );
  const totalWaste = production.reduce((sum, p) => sum + p.wastedQty, 0);
  const totalRedistributed = production.reduce(
    (sum, p) => sum + p.redistributedQty,
    0
  );
  const wasteRate =
    totalPrepared > 0 ? ((totalWaste / totalPrepared) * 100).toFixed(1) : "0.0";

  // Typed codes today; a scanned QR payload parses to the same code later.
  const tokenCodeQuery = parseTokenInput(tokenQuery);
  const nameQuery = tokenQuery.trim().toLowerCase();
  const matchedToken = tokenCodeQuery
    ? tokens.find(
        (t) =>
          t.tokenCode.toUpperCase() === tokenCodeQuery ||
          t.customerName.toLowerCase().includes(nameQuery)
      )
    : undefined;

  return (
    <KitchenShell>
      <div className="space-y-6">
        {/* KPI Bento Grid */}
        <FadeInView>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Pale Lime Hero Card */}
            <SpotlightSurface className="rounded-[1.75rem] bg-[#E9F4A3] text-[#132613] p-5 flex flex-col justify-between shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#233F21]">
                  Actual Pre-Orders
                </span>
                <ClipboardList className="w-5 h-5 text-[#4C762D]" />
              </div>
              <div className="mt-3">
                <p className="font-display text-4xl sm:text-5xl font-bold leading-none">
                  {totalPreorders}
                </p>
                <p className="text-xs font-semibold text-[#233F21]/80 mt-1.5">
                  Live pre-paid confirmed demand
                </p>
              </div>
            </SpotlightSurface>

            {/* Card 2: Sage Card */}
            <SpotlightSurface className="rounded-[1.75rem] bg-[#C9D89D] text-[#132613] p-5 flex flex-col justify-between shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#233F21]">
                  Prepared / Left
                </span>
                <Utensils className="w-5 h-5 text-[#233F21]" />
              </div>
              <div className="mt-3">
                <p className="font-display text-4xl sm:text-5xl font-bold leading-none">
                  {totalPrepared}
                  <span className="text-2xl text-[#3A5E2A]">
                    {" "}
                    / {totalRemaining}
                  </span>
                </p>
                <p className="text-xs font-semibold text-[#233F21]/80 mt-1.5">
                  Remaining stock ready for counter/pickup
                </p>
              </div>
            </SpotlightSurface>

            {/* Card 3: Dark Forest Surface */}
            <SpotlightSurface className="rounded-[1.75rem] bg-[#162A17] border border-[#90A955]/25 p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#90A955]">
                  Total Served
                </span>
                <CheckCircle2 className="w-5 h-5 text-[#90A955]" />
              </div>
              <div className="mt-3">
                <p className="font-display text-4xl sm:text-5xl font-bold text-white leading-none">
                  {totalServed}
                </p>
                <p className="text-xs text-[#9CB092] mt-1.5">
                  Pre-order pickups + counter walk-ins
                </p>
              </div>
            </SpotlightSurface>

            {/* Card 4: Waste & Surplus */}
            <SpotlightSurface className="rounded-[1.75rem] bg-[#162A17] border border-[#90A955]/25 p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#E9F4A3]">
                  Waste Rate
                </span>
                <TrendingDown className="w-5 h-5 text-[#90A955]" />
              </div>
              <div className="mt-3">
                <p className="font-display text-4xl sm:text-5xl font-bold text-white leading-none">
                  {wasteRate}%
                </p>
                <p className="text-xs text-[#9CB092] mt-1.5">
                  {totalWaste} wasted • {totalRedistributed} redistributed
                </p>
              </div>
            </SpotlightSurface>
          </section>
        </FadeInView>

        {/* Main 12-Col Desktop Workspace */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Current Demand & Prep Table */}
          <div className="xl:col-span-7 rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Current Demand by Item & Portion
                </h2>
                <p className="text-xs text-[#9CB092]">
                  Actual pre-orders grouped by Half / Regular / Large vs
                  prepared quantity
                </p>
              </div>
              <Link
                href="/production"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#233F21] hover:bg-[#90A955] text-[#E9F4A3] hover:text-[#0D1B0E] px-4 py-2 text-xs font-bold transition-colors"
              >
                <span>Update Prep</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#90A955]/15 text-[11px] uppercase tracking-wider text-[#9CB092]">
                    <th className="py-2.5 pr-3">Menu Item</th>
                    <th className="py-2.5 px-2 text-center">H / R / L</th>
                    <th className="py-2.5 px-2 text-right">Pre-Orders</th>
                    <th className="py-2.5 px-2 text-right">Prepared</th>
                    <th className="py-2.5 pl-2 text-right">Remaining</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#90A955]/10 text-sm">
                  {production.map((item) => {
                    const preTotal = getTotalPreorders(item);
                    const rem = getRemainingQty(item);
                    return (
                      <tr key={item.id} className="hover:bg-[#192F1A]/60">
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              style={{ backgroundColor: item.cardBg }}
                              className="w-3 h-3 rounded-full shrink-0"
                            />
                            <div>
                              <p className="font-semibold text-white">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-[#9CB092] capitalize">
                                {item.mealPeriod} • Counter:{" "}
                                {item.servedCounter}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-center font-mono text-xs text-[#C4D3BC]">
                          {item.preorderHalf} / {item.preorderRegular} /{" "}
                          {item.preorderLarge}
                        </td>
                        <td className="py-3 px-2 text-right font-display text-lg font-bold text-[#E9F4A3]">
                          {preTotal}
                        </td>
                        <td className="py-3 px-2 text-right font-semibold text-white">
                          {item.actualPreparedQty}
                        </td>
                        <td className="py-3 pl-2 text-right">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              rem <= 8
                                ? "bg-[#E87A64]/20 text-[#E87A64]"
                                : "bg-[#90A955]/25 text-[#C6DC76]"
                            }`}
                          >
                            {rem} {item.unit}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right 5 Cols: Instant Token Verification */}
          <div className="xl:col-span-5 rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Quick Token Verify
                </h2>
                <p className="text-xs text-[#9CB092]">
                  Validate QR token & redeem at counter
                </p>
              </div>
              <Link
                href="/tokens"
                className="text-xs font-bold text-[#90A955] hover:text-[#E9F4A3]"
              >
                Full Queue →
              </Link>
            </div>

            <div className="flex items-center gap-2 rounded-full bg-[#0D1B0E] border border-[#90A955]/25 px-4 h-12">
              <Search className="w-4 h-4 text-[#90A955] shrink-0" />
              <input
                type="text"
                value={tokenQuery}
                onChange={(e) => setTokenQuery(e.target.value)}
                placeholder="Scan or type FWR-LCH-4829..."
                className="flex-1 bg-transparent text-sm font-mono text-white placeholder:text-[#5F7358] focus:outline-none"
              />
            </div>

            {/* Quick select sample tokens */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {tokens.slice(0, 4).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTokenQuery(t.tokenCode)}
                  className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-mono font-bold cursor-pointer ${
                    tokenQuery === t.tokenCode
                      ? "bg-[#90A955] text-[#0D1B0E]"
                      : "bg-[#0D1B0E] text-[#9CB092] hover:text-white"
                  }`}
                >
                  {t.tokenCode}
                </button>
              ))}
            </div>

            {matchedToken ? (
              <div className="rounded-3xl bg-[#0D1B0E] border border-[#90A955]/30 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono text-[#90A955] font-bold">
                      {matchedToken.tokenCode} • {matchedToken.counter}
                    </span>
                    <h3 className="font-display text-xl font-bold text-white mt-0.5">
                      {matchedToken.customerName}
                    </h3>
                    <p className="text-xs text-[#9CB092] capitalize">
                      {matchedToken.customerRole} • {matchedToken.institutionalId}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-[#E9F4A3] text-[#132613]">
                    {matchedToken.status}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#162A17] p-3 text-xs flex justify-between">
                  <span className="text-white font-semibold">
                    {matchedToken.quantity}x {matchedToken.itemName} (
                    {matchedToken.portion})
                  </span>
                  <span className="text-[#9CB092]">
                    {matchedToken.pickupSlot}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={matchedToken.status === "collected"}
                    onClick={() =>
                      updateTokenStatus(matchedToken.id, "collected")
                    }
                    className="h-10 rounded-full bg-white text-[#132613] font-bold text-xs hover:bg-[#E9F4A3] disabled:opacity-40 cursor-pointer"
                  >
                    Redeem & Collect
                  </button>
                  <button
                    type="button"
                    disabled={
                      matchedToken.status === "collected" ||
                      matchedToken.status === "no-show"
                    }
                    onClick={() => updateTokenStatus(matchedToken.id, "no-show")}
                    className="h-10 rounded-full bg-[#E87A64]/15 text-[#E87A64] font-bold text-xs hover:bg-[#E87A64]/25 disabled:opacity-40 cursor-pointer"
                  >
                    Mark No-Show
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl bg-[#0D1B0E] p-6 text-center text-xs text-[#9CB092]">
                <QrCode className="w-7 h-7 text-[#90A955] mx-auto mb-2" />
                Enter a token code above to verify student/faculty pickup.
              </div>
            )}
          </div>
        </section>

        {/* Bottom 2-Col Split: Active Counter Orders + Waste & Surplus Feed */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Active Counter Orders */}
          <div className="rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-2xl bg-[#90A955] text-[#0D1B0E] flex items-center justify-center">
                  <ShoppingCart className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Live Counter Orders
                  </h2>
                  <p className="text-xs text-[#9CB092]">
                    On-demand walk-in orders
                  </p>
                </div>
              </div>
              <Link
                href="/counter-orders"
                className="text-xs font-bold text-[#90A955] hover:text-[#E9F4A3]"
              >
                Open POS →
              </Link>
            </div>

            <div className="space-y-2.5">
              {counterOrders.slice(0, 3).map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl bg-[#0D1B0E] border border-[#90A955]/15 p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#E9F4A3]">
                        {order.orderNumber}
                      </span>
                      <span className="text-[11px] text-[#9CB092]">
                        {order.createdAt}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-white mt-0.5">
                      {order.items
                        .map((i) => `${i.quantity}x ${i.name}`)
                        .join(", ")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-base text-[#90A955]">
                      ₹{order.totalAmount}
                    </span>
                    {order.status !== "collected" ? (
                      <button
                        type="button"
                        onClick={() => advanceCounterOrder(order.id)}
                        className="px-3.5 py-1.5 rounded-full bg-[#233F21] hover:bg-[#90A955] text-[#E9F4A3] hover:text-[#0D1B0E] text-xs font-bold transition-colors cursor-pointer"
                      >
                        {order.status === "preparing"
                          ? "Mark Ready"
                          : "Mark Collected"}
                      </button>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-[#90A955]/20 text-[#90A955] text-[11px] font-bold">
                        Collected
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Waste & Redistribution Log */}
          <div className="rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-2xl bg-[#E9F4A3] text-[#132613] flex items-center justify-center">
                  <Recycle className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Leftovers, Waste & Redistribution
                  </h2>
                  <p className="text-xs text-[#9CB092]">
                    Tracked separately against remaining stock
                  </p>
                </div>
              </div>
              <Link
                href="/waste"
                className="text-xs font-bold text-[#90A955] hover:text-[#E9F4A3]"
              >
                Log Entry →
              </Link>
            </div>

            <div className="space-y-2.5">
              {wasteRecords.slice(0, 2).map((w) => (
                <div
                  key={w.id}
                  className="rounded-2xl bg-[#0D1B0E] border border-[#E87A64]/20 p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {w.itemName}
                    </p>
                    <p className="text-xs text-[#9CB092] capitalize">
                      Reason: {w.reason.replace("_", " ")} • {w.recordedAt}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#E87A64]/15 text-[#E87A64] text-xs font-bold">
                    -{w.quantity} {w.unit}
                  </span>
                </div>
              ))}
              {redistributionRecords.slice(0, 1).map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {r.itemName} → {r.destination}
                    </p>
                    <p className="text-xs text-[#9CB092]">
                      Redistributed by {r.recordedBy}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#90A955]/20 text-[#C6DC76] text-xs font-bold">
                    +{r.quantity} {r.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </KitchenShell>
  );
}
