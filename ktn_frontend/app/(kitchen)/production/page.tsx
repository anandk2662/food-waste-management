"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CalendarDays, Check, ClipboardList, Edit3 } from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import {
  getRemainingQty,
  getTotalPreorders,
  useKitchenStore,
} from "@/lib/kitchen-store";
import { useToast } from "@/components/toast-provider";

function toLocalIso(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

const emptySubscribe = () => () => {};
let cachedTomorrowIso = "";

function getTomorrowIsoSnapshot(): string {
  if (!cachedTomorrowIso) {
    const tmrw = new Date();
    tmrw.setDate(tmrw.getDate() + 1);
    cachedTomorrowIso = toLocalIso(tmrw);
  }
  return cachedTomorrowIso;
}

export default function ProductionPage() {
  const { production, productionDate, setProductionDate, updateProduction } =
    useKitchenStore();
  const toast = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [plannedInput, setPlannedInput] = useState(0);
  const [preparedInput, setPreparedInput] = useState(0);
  const tomorrowIso = useSyncExternalStore(
    emptySubscribe,
    getTomorrowIsoSnapshot,
    () => ""
  );

  const startEdit = (id: string, planned: number, prepared: number) => {
    setEditingId(id);
    setPlannedInput(planned);
    setPreparedInput(prepared);
  };

  const saveEdit = async (id: string) => {
    await updateProduction(id, plannedInput, preparedInput);
    toast.success("Batch production targets saved.", "Production Updated");
    setEditingId(null);
  };

  return (
    <KitchenShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#90A955]">
              <ClipboardList className="w-3.5 h-3.5" />
              Demand &amp; Batch Preparation
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-0.5">
              Production Reconciliation
            </h2>
            <p className="text-xs sm:text-sm text-[#9CB092] mt-1">
              Demand counts reflect actual confirmed pre-orders by portion.
              Record planned and actual prepared batches below.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#162A17] border border-[#90A955]/20 p-1 self-start">
            <button
              type="button"
              onClick={() => setProductionDate("")}
              className={`h-8 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                productionDate === ""
                  ? "bg-[#90A955] text-[#0D1B0E]"
                  : "text-[#9CB092] hover:text-white"
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Today
            </button>
            {tomorrowIso && (
              <button
                type="button"
                onClick={() => setProductionDate(tomorrowIso)}
                className={`h-8 px-4 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  productionDate === tomorrowIso
                    ? "bg-[#E9F4A3] text-[#132613]"
                    : "text-[#9CB092] hover:text-white"
                }`}
              >
                Tomorrow
              </button>
            )}
          </div>
        </div>

        {production.length === 0 ? (
          <div className="rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-8 text-center space-y-3">
            <p className="font-display text-2xl font-bold text-white">
              No dishes scheduled for {productionDate ? productionDate : "today"}
            </p>
            <p className="text-xs text-[#9CB092]">
              Create a menu and add food items under Menus &amp; Slots to start tracking demand.
            </p>
            <Link
              href="/menus"
              className="inline-flex h-10 px-5 rounded-full bg-[#90A955] text-[#0D1B0E] font-bold text-xs items-center hover:bg-[#E9F4A3]"
            >
              Go to Menus &amp; Slots
            </Link>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {production.map((item) => {
            const totalPre = getTotalPreorders(item);
            const remaining = getRemainingQty(item);
            const isEditing = editingId === item.id;
            const totalServed = item.servedPreorder + item.servedCounter;
            const fillPct =
              item.actualPreparedQty > 0
                ? Math.min(
                    100,
                    Math.round((totalServed / item.actualPreparedQty) * 100)
                  )
                : 0;

            return (
              <div
                key={item.id}
                className="rounded-[1.75rem] bg-[#162A17] border border-[#90A955]/20 p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      style={{ backgroundColor: item.cardBg }}
                      className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-[#132613] mb-1.5"
                    >
                      {item.mealPeriod}
                    </span>
                    <h3 className="font-display text-2xl font-bold text-white leading-tight">
                      {item.name}
                    </h3>
                  </div>

                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={() =>
                        startEdit(
                          item.id,
                          item.plannedQty,
                          item.actualPreparedQty
                        )
                      }
                      className="w-9 h-9 rounded-full bg-[#233F21] text-[#E9F4A3] hover:bg-[#90A955] hover:text-[#0D1B0E] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      aria-label={`Edit ${item.name} batch`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => saveEdit(item.id)}
                      className="h-9 px-3.5 rounded-full bg-[#90A955] text-[#0D1B0E] font-bold text-xs inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Save
                    </button>
                  )}
                </div>

                {/* Actual Pre-Order Portion Breakdown */}
                <div className="rounded-2xl bg-[#0D1B0E] border border-[#90A955]/15 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#9CB092] font-semibold">
                      Confirmed Pre-Orders
                    </span>
                    <span className="font-display text-lg font-bold text-[#E9F4A3]">
                      {totalPre} {item.unit}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-[#162A17] py-1.5">
                      <p className="text-[10px] text-[#9CB092]">Half</p>
                      <p className="font-bold text-xs text-white">
                        {item.preorderHalf}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#162A17] py-1.5">
                      <p className="text-[10px] text-[#9CB092]">Regular</p>
                      <p className="font-bold text-xs text-white">
                        {item.preorderRegular}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#162A17] py-1.5">
                      <p className="text-[10px] text-[#9CB092]">Large</p>
                      <p className="font-bold text-xs text-white">
                        {item.preorderLarge}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Planned / Actual Inputs or Display */}
                {isEditing ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#9CB092] mb-1">
                        Planned Qty
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={plannedInput}
                        onChange={(e) =>
                          setPlannedInput(Number(e.target.value))
                        }
                        className="w-full h-10 rounded-xl bg-[#0D1B0E] border border-[#90A955] px-3 text-sm font-bold text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#9CB092] mb-1">
                        Actual Prepared
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={preparedInput}
                        onChange={(e) =>
                          setPreparedInput(Number(e.target.value))
                        }
                        className="w-full h-10 rounded-xl bg-[#0D1B0E] border border-[#90A955] px-3 text-sm font-bold text-white focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-xl bg-[#192F1A] p-2.5">
                      <p className="text-[#9CB092]">Planned</p>
                      <p className="font-display text-lg font-bold text-white">
                        {item.plannedQty}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#192F1A] p-2.5">
                      <p className="text-[#9CB092]">Prepared</p>
                      <p className="font-display text-lg font-bold text-white">
                        {item.actualPreparedQty}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#233F21] p-2.5">
                      <p className="text-[#E9F4A3]">Remaining</p>
                      <p className="font-display text-lg font-bold text-[#E9F4A3]">
                        {remaining}
                      </p>
                    </div>
                  </div>
                )}

                {/* Consumption Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-[#9CB092]">
                    <span>
                      Served: {totalServed} (Pre {item.servedPreorder} + Counter{" "}
                      {item.servedCounter})
                    </span>
                    <span className="font-bold text-[#90A955]">{fillPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0D1B0E] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#90A955] transition-all"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
    </KitchenShell>
  );
}
