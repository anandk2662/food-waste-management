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
  UtensilsCrossed,
} from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import {
  getRemainingQty,
  getTotalPreorders,
  useKitchenStore,
} from "@/lib/kitchen-store";
import { parseTokenInput } from "@/lib/token-input";

const QUICK_ACTIONS = [
  {
    href: "/tokens",
    label: "Scan Pickup QR",
    desc: "Verify & hand over orders",
    icon: QrCode,
  },
  {
    href: "/production",
    label: "Update Prep",
    desc: "Log planned vs cooked",
    icon: ClipboardList,
  },
  {
    href: "/counter-orders",
    label: "Counter POS",
    desc: "Create walk-in order",
    icon: ShoppingCart,
  },
  {
    href: "/menus",
    label: "Menus & Slots",
    desc: "Edit dishes & schedules",
    icon: UtensilsCrossed,
  },
];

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

  const totalPreorders = production.reduce((s, p) => s + getTotalPreorders(p), 0);
  const totalPrepared = production.reduce((s, p) => s + p.actualPreparedQty, 0);
  const totalRemaining = production.reduce((s, p) => s + getRemainingQty(p), 0);
  const totalServed = production.reduce(
    (s, p) => s + p.servedPreorder + p.servedCounter,
    0
  );
  const totalWaste = production.reduce((s, p) => s + p.wastedQty, 0);
  const totalRedistributed = production.reduce(
    (s, p) => s + p.redistributedQty,
    0
  );
  const wasteRate =
    totalPrepared > 0 ? ((totalWaste / totalPrepared) * 100).toFixed(1) : "0.0";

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
        {/* Clean Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
              Service Overview
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-0.5">
              Today&apos;s Kitchen Status
            </h2>
          </div>
          <Link
            href="/analytics"
            className="text-xs font-semibold text-muted-ink hover:text-ink inline-flex items-center gap-1 self-start sm:self-auto"
          >
            View full analytics
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 4-Card KPI Row */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl bg-card border border-line p-4 sm:p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">
              Pre-Orders
            </p>
            <p className="font-display text-3xl sm:text-4xl font-bold text-ink mt-2 leading-none">
              {totalPreorders}
            </p>
            <p className="text-[11px] text-subtle-ink mt-1.5">
              Confirmed online demand
            </p>
          </div>

          <div className="rounded-2xl bg-card border border-line p-4 sm:p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">
              Prepared / Left
            </p>
            <p className="font-display text-3xl sm:text-4xl font-bold text-ink mt-2 leading-none">
              {totalPrepared}
              <span className="text-xl sm:text-2xl text-accent">
                {" "}
                / {totalRemaining}
              </span>
            </p>
            <p className="text-[11px] text-subtle-ink mt-1.5">
              Available for pickup &amp; POS
            </p>
          </div>

          <div className="rounded-2xl bg-card border border-line p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">
                Total Served
              </p>
              <CheckCircle2 className="w-4 h-4 text-accent" />
            </div>
            <p className="font-display text-3xl sm:text-4xl font-bold text-ink mt-2 leading-none">
              {totalServed}
            </p>
            <p className="text-[11px] text-subtle-ink mt-1.5">
              Pre-orders + walk-in orders
            </p>
          </div>

          <div className="rounded-2xl bg-card border border-line p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">
                Waste Rate
              </p>
              <TrendingDown className="w-4 h-4 text-[#F43F5E]" />
            </div>
            <p className="font-display text-3xl sm:text-4xl font-bold text-ink mt-2 leading-none">
              {wasteRate}%
            </p>
            <p className="text-[11px] text-subtle-ink mt-1.5">
              {totalWaste} wasted • {totalRedistributed} donated
            </p>
          </div>
        </section>

        {/* Quick Actions Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group rounded-2xl bg-elevated border border-line hover:border-line-strong hover:bg-hover p-3.5 sm:p-4 flex items-center gap-3 transition-colors"
              >
                <span className="w-9 h-9 rounded-xl bg-card border border-line text-accent flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-ink truncate">
                    {action.label}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-muted-ink truncate">
                    {action.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </section>

        {/* Main Focus Workspace */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Prep Progress */}
          <div className="xl:col-span-7 rounded-2xl bg-card border border-line p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-ink">
                  Today&apos;s Prep Progress
                </h3>
                <p className="text-xs text-muted-ink">
                  Track confirmed demand against cooked batches
                </p>
              </div>
              <Link
                href="/production"
                className="text-xs font-semibold text-accent hover:underline shrink-0"
              >
                Manage →
              </Link>
            </div>

            {production.length === 0 ? (
              <div className="rounded-xl bg-elevated border border-line p-6 text-center space-y-2">
                <p className="text-sm font-semibold text-ink">
                  No dishes scheduled today
                </p>
                <p className="text-xs text-muted-ink">
                  Add a menu and dishes under Menus &amp; Slots.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {production.slice(0, 6).map((item) => {
                  const pre = getTotalPreorders(item);
                  const rem = getRemainingQty(item);
                  const served = item.servedPreorder + item.servedCounter;
                  const pct =
                    item.actualPreparedQty > 0
                      ? Math.min(100, Math.round((served / item.actualPreparedQty) * 100))
                      : 0;
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-elevated border border-line p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-muted-ink capitalize">
                            {item.mealPeriod} • Pre-orders: {pre} • Cooked:{" "}
                            {item.actualPreparedQty}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            rem <= 8
                              ? "bg-[#F43F5E]/15 text-[#F43F5E]"
                              : "bg-accent-soft text-accent"
                          }`}
                        >
                          {rem} left
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-card overflow-hidden">
                        <div
                          className="h-full rounded-full bg-accent transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Quick Token Check-In */}
          <div className="xl:col-span-5 rounded-2xl bg-card border border-line p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-ink">
                  Quick Token Check-In
                </h3>
                <p className="text-xs text-muted-ink">
                  Lookup a code or student name
                </p>
              </div>
              <Link
                href="/tokens"
                className="text-xs font-semibold text-accent hover:underline"
              >
                Full Queue →
              </Link>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-elevated border border-line px-3.5 h-11">
              <Search className="w-4 h-4 text-muted-ink shrink-0" />
              <input
                type="text"
                value={tokenQuery}
                onChange={(e) => setTokenQuery(e.target.value)}
                placeholder="Type code (e.g. FWR-LCH-4829)..."
                className="flex-1 bg-transparent text-sm font-mono text-ink placeholder:text-subtle-ink focus:outline-none"
              />
            </div>

            {tokens.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {tokens.slice(0, 4).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTokenQuery(t.tokenCode)}
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold cursor-pointer border transition-colors ${
                      tokenQuery === t.tokenCode
                        ? "bg-cta text-cta-ink border-transparent"
                        : "bg-elevated text-muted-ink border-line hover:text-ink"
                    }`}
                  >
                    {t.tokenCode}
                  </button>
                ))}
              </div>
            )}

            {matchedToken ? (
              <div className="rounded-xl bg-elevated border border-line-strong p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono text-accent font-semibold">
                      {matchedToken.tokenCode} • {matchedToken.counter}
                    </p>
                    <p className="font-display text-lg font-bold text-ink truncate mt-0.5">
                      {matchedToken.customerName}
                    </p>
                    <p className="text-xs text-muted-ink">
                      {matchedToken.quantity}× {matchedToken.itemName} (
                      {matchedToken.portion})
                    </p>
                  </div>
                  <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-accent text-accent-ink">
                    {matchedToken.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={matchedToken.status === "collected"}
                    onClick={() =>
                      updateTokenStatus(matchedToken.id, "collected")
                    }
                    className="h-9 rounded-full bg-cta text-cta-ink font-bold text-xs hover:opacity-90 disabled:opacity-40 cursor-pointer"
                  >
                    Collect Order
                  </button>
                  <button
                    type="button"
                    disabled={
                      matchedToken.status === "collected" ||
                      matchedToken.status === "no-show"
                    }
                    onClick={() => updateTokenStatus(matchedToken.id, "no-show")}
                    className="h-9 rounded-full bg-[#F43F5E]/15 text-[#F43F5E] font-bold text-xs hover:bg-[#F43F5E]/25 disabled:opacity-40 cursor-pointer"
                  >
                    No-Show
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-elevated border border-line p-6 text-center text-xs text-muted-ink">
                <QrCode className="w-6 h-6 text-accent mx-auto mb-2" />
                Select a chip above or enter a token code to verify pickup.
              </div>
            )}
          </div>
        </section>

        {/* Bottom Compact Activity Row */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Counter Orders */}
          <div className="rounded-2xl bg-card border border-line p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-accent" />
                <h3 className="font-display text-lg font-bold text-ink">
                  Walk-In Orders
                </h3>
              </div>
              <Link
                href="/counter-orders"
                className="text-xs font-semibold text-accent hover:underline"
              >
                Open POS →
              </Link>
            </div>

            {counterOrders.length === 0 ? (
              <p className="text-xs text-muted-ink py-4">
                No walk-in orders recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {counterOrders.slice(0, 3).map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl bg-elevated border border-line p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-semibold text-accent">
                        {order.orderNumber} • {order.createdAt}
                      </p>
                      <p className="text-xs font-semibold text-ink truncate mt-0.5">
                        {order.items
                          .map((i) => `${i.quantity}× ${i.name}`)
                          .join(", ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-ink">
                        ₹{order.totalAmount}
                      </span>
                      {order.status !== "collected" ? (
                        <button
                          type="button"
                          onClick={() => advanceCounterOrder(order.id)}
                          className="px-2.5 py-1 rounded-full bg-cta text-cta-ink text-[11px] font-bold hover:opacity-90 cursor-pointer"
                        >
                          {order.status === "preparing" ? "Ready" : "Done"}
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-muted-ink">
                          Served
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Waste & Surplus */}
          <div className="rounded-2xl bg-card border border-line p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Recycle className="w-4 h-4 text-accent" />
                <h3 className="font-display text-lg font-bold text-ink">
                  Waste &amp; Surplus Log
                </h3>
              </div>
              <Link
                href="/waste"
                className="text-xs font-semibold text-accent hover:underline"
              >
                Log Entry →
              </Link>
            </div>

            {wasteRecords.length === 0 && redistributionRecords.length === 0 ? (
              <p className="text-xs text-muted-ink py-4">
                No waste or redistribution entries logged yet.
              </p>
            ) : (
              <div className="space-y-2">
                {wasteRecords.slice(0, 2).map((w) => (
                  <div
                    key={w.id}
                    className="rounded-xl bg-elevated border border-line p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        {w.itemName}
                      </p>
                      <p className="text-[11px] text-muted-ink capitalize">
                        {w.reason.replaceAll("_", " ")} • {w.recordedAt}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F43F5E]/15 text-[#F43F5E] text-[11px] font-bold shrink-0">
                      -{w.quantity} {w.unit}
                    </span>
                  </div>
                ))}
                {redistributionRecords.slice(0, 1).map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl bg-elevated border border-line p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        {r.itemName} → {r.destination}
                      </p>
                      <p className="text-[11px] text-muted-ink">
                        Redistributed by {r.recordedBy}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-[11px] font-bold shrink-0">
                      +{r.quantity} {r.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </KitchenShell>
  );
}
