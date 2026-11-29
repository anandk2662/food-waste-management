"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Clock, QrCode, Search, UserX } from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import { type TokenStatus, useKitchenStore } from "@/lib/kitchen-store";

const STATUS_FILTERS: (TokenStatus | "all")[] = [
  "all",
  "ordered",
  "preparing",
  "ready",
  "collected",
  "no-show",
];

export default function TokensQueuePage() {
  const { tokens, updateTokenStatus } = useKitchenStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TokenStatus | "all">("all");

  const filtered = useMemo(() => {
    return tokens.filter((t) => {
      const matchStatus = statusFilter === "all" || t.status === statusFilter;
      const matchSearch =
        query.trim() === "" ||
        t.tokenCode.toLowerCase().includes(query.toLowerCase()) ||
        t.customerName.toLowerCase().includes(query.toLowerCase()) ||
        t.institutionalId.toLowerCase().includes(query.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [tokens, query, statusFilter]);

  return (
    <KitchenShell>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#90A955]">
              <QrCode className="w-3.5 h-3.5" />
              Token Verification & Pickup Queue
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-0.5">
              Digital Token Redemption
            </h2>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-[#162A17] border border-[#90A955]/25 px-4 h-12 w-full lg:w-96">
            <Search className="w-4 h-4 text-[#90A955]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Scan QR code, token, or student ID..."
              className="flex-1 bg-transparent text-sm text-white placeholder:text-[#5F7358] focus:outline-none"
            />
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`shrink-0 h-10 px-4 rounded-full text-xs font-bold capitalize transition-colors cursor-pointer ${
                statusFilter === st
                  ? "bg-white text-[#132613]"
                  : "bg-[#162A17] text-[#B5C6AC] hover:bg-[#233F21]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Token Queue Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((tok) => {
            const pillColor =
              tok.status === "ready"
                ? "bg-[#E9F4A3] text-[#132613]"
                : tok.status === "collected"
                ? "bg-[#90A955]/25 text-[#C6DC76]"
                : tok.status === "no-show"
                ? "bg-[#E87A64]/20 text-[#E87A64]"
                : "bg-[#233F21] text-white";

            return (
              <div
                key={tok.id}
                className="rounded-[1.75rem] bg-[#162A17] border border-[#90A955]/20 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[#E9F4A3]">
                      {tok.tokenCode}
                    </span>
                    <span
                      className={`px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${pillColor}`}
                    >
                      {tok.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-2xl font-bold text-white leading-tight">
                      {tok.customerName}
                    </h3>
                    <p className="text-xs text-[#9CB092] capitalize">
                      {tok.customerRole} • {tok.institutionalId}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#0D1B0E] p-3.5 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#9CB092]">Order</span>
                      <span className="font-bold text-white">
                        {tok.quantity}x {tok.itemName} ({tok.portion})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#9CB092]">Pickup Slot</span>
                      <span className="text-[#E9F4A3] font-semibold inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {tok.pickupSlot} • {tok.counter}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                {tok.status !== "collected" && tok.status !== "no-show" ? (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {tok.status === "ordered" && (
                      <button
                        type="button"
                        onClick={() => updateTokenStatus(tok.id, "preparing")}
                        className="col-span-2 h-10 rounded-full bg-[#233F21] hover:bg-[#90A955] text-[#E9F4A3] hover:text-[#0D1B0E] font-bold text-xs cursor-pointer transition-colors"
                      >
                        Start Preparing
                      </button>
                    )}
                    {tok.status === "preparing" && (
                      <button
                        type="button"
                        onClick={() => updateTokenStatus(tok.id, "ready")}
                        className="col-span-2 h-10 rounded-full bg-[#90A955] text-[#0D1B0E] font-bold text-xs hover:bg-[#E9F4A3] cursor-pointer transition-colors"
                      >
                        Mark Ready for Pickup
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateTokenStatus(tok.id, "collected")}
                      className="h-10 rounded-full bg-white text-[#132613] font-bold text-xs hover:bg-[#E9F4A3] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Collect
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTokenStatus(tok.id, "no-show")}
                      className="h-10 rounded-full bg-[#E87A64]/15 text-[#E87A64] hover:bg-[#E87A64]/25 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      No-Show
                    </button>
                  </div>
                ) : (
                  <div className="text-xs font-semibold text-[#9CB092] text-center py-2 rounded-full bg-[#0D1B0E]">
                    {tok.status === "collected"
                      ? "✓ Token Redeemed & Attendance Logged"
                      : "Marked as No-Show"}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </KitchenShell>
  );
}
