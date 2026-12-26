"use client";

import React, { useState } from "react";
import { HeartHandshake, Recycle, Trash2 } from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import {
  getRemainingQty,
  type WasteReason,
  useKitchenStore,
} from "@/lib/kitchen-store";
import { useToast } from "@/components/toast-provider";

const WASTE_REASONS: { id: WasteReason; label: string }[] = [
  { id: "overproduction", label: "Overproduction" },
  { id: "customer_leftovers", label: "Customer Leftovers" },
  { id: "spoilage", label: "Spoilage" },
  { id: "damaged", label: "Damaged / Dropped" },
  { id: "other", label: "Other" },
];

export default function WasteRedistributionPage() {
  const {
    production,
    wasteRecords,
    redistributionRecords,
    recordWaste,
    recordRedistribution,
  } = useKitchenStore();

  const toast = useToast();
  const [wasteItemId, setWasteItemId] = useState("");
  const [wasteQty, setWasteQty] = useState(1);
  const [wasteReason, setWasteReason] = useState<WasteReason>("overproduction");

  const [redItemId, setRedItemId] = useState("");
  const [redQty, setRedQty] = useState(2);
  const [redDestination, setRedDestination] = useState(
    "Campus Evening Hostel Kitchen"
  );

  // Data loads after mount, so fall back to the first dish until one is picked.
  const activeWasteItemId = wasteItemId || production[0]?.id || "";
  const activeRedItemId = redItemId || production[0]?.id || "";
  const selectedWasteProd = production.find((p) => p.id === activeWasteItemId);
  const selectedRedProd = production.find((p) => p.id === activeRedItemId);

  const handleWasteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await recordWaste({
      itemId: activeWasteItemId,
      quantity: wasteQty,
      reason: wasteReason,
    });
    if (res.ok) {
      toast.success("Waste record saved & stock reconciled.", "Waste Logged");
      setWasteQty(1);
    } else {
      toast.error(res.error ?? "Invalid quantity", "Validation Error");
    }
  };

  const handleRedistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await recordRedistribution({
      itemId: activeRedItemId,
      quantity: redQty,
      destination: redDestination,
    });
    if (res.ok) {
      toast.success(
        "Surplus food redistribution recorded!",
        "Surplus Redistributed"
      );
      setRedQty(1);
    } else {
      toast.error(res.error ?? "Invalid quantity", "Validation Error");
    }
  };

  return (
    <KitchenShell>
      <div className="space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F97316]">
            <Recycle className="w-3.5 h-3.5" />
            Leftovers, Waste & Surplus Tracking
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF6F0] mt-0.5">
            Waste & Redistribution Log
          </h2>
          <p className="text-xs sm:text-sm text-[#B8AFA6] mt-1">
            Wasted + redistributed quantities are validated strictly against
            each dish&apos;s remaining prepared stock.
          </p>
        </div>

        {/* Dual Action Forms */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Record Waste Form */}
          <form
            onSubmit={handleWasteSubmit}
            className="rounded-[2rem] bg-[#1C1814] border border-[#F43F5E]/30 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-2xl bg-[#F43F5E]/20 text-[#FDA4AF] flex items-center justify-center">
                  <Trash2 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
                    Record Waste
                  </h3>
                  <p className="text-xs text-[#B8AFA6]">
                    {selectedWasteProd
                      ? `Remaining: ${getRemainingQty(selectedWasteProd)} ${selectedWasteProd.unit}`
                      : ""}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                  Menu Item
                </label>
                <select
                  value={activeWasteItemId}
                  onChange={(e) => setWasteItemId(e.target.value)}
                  className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0] focus:outline-none"
                >
                  {production.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({getRemainingQty(p)} {p.unit} left)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                  Quantity
                </label>
                <input
                  type="number"
                  min={1}
                  value={wasteQty}
                  onChange={(e) => setWasteQty(Number(e.target.value))}
                  className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm font-bold text-[#FAF6F0] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                Waste Reason
              </label>
              <div className="flex flex-wrap gap-2">
                {WASTE_REASONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setWasteReason(r.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      wasteReason === r.id
                        ? "bg-[#F43F5E] text-[#FAF6F0]"
                        : "bg-[#120F0D] text-[#D6CFC7] hover:text-[#FAF6F0]"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-full bg-white text-[#0F0D0B] font-bold text-sm hover:bg-[#F43F5E] hover:text-white transition-colors cursor-pointer"
            >
              Save Waste Record
            </button>
          </form>

          {/* Record Surplus Redistribution Form */}
          <form
            onSubmit={handleRedistSubmit}
            className="rounded-[2rem] bg-[#1C1814] border border-[#F97316]/30 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-2xl bg-[#F97316]/20 text-[#F97316] flex items-center justify-center">
                <HeartHandshake className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
                  Redistribute Surplus
                </h3>
                <p className="text-xs text-[#B8AFA6]">
                  {selectedRedProd
                    ? `Remaining: ${getRemainingQty(selectedRedProd)} ${selectedRedProd.unit}`
                    : ""}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                  Menu Item
                </label>
                <select
                  value={activeRedItemId}
                  onChange={(e) => setRedItemId(e.target.value)}
                  className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm text-[#FAF6F0] focus:outline-none"
                >
                  {production.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({getRemainingQty(p)} {p.unit} left)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                  Quantity
                </label>
                <input
                  type="number"
                  min={1}
                  value={redQty}
                  onChange={(e) => setRedQty(Number(e.target.value))}
                  className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-3 text-sm font-bold text-[#FAF6F0] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#B8AFA6] mb-1.5">
                Redistribution Destination
              </label>
              <input
                type="text"
                value={redDestination}
                onChange={(e) => setRedDestination(e.target.value)}
                required
                className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#F97316]/25 px-4 text-sm text-[#FAF6F0] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-full bg-[#FDE68A] text-[#0F0D0B] font-bold text-sm hover:bg-[#F97316] transition-colors cursor-pointer"
            >
              Record Surplus Redistribution
            </button>
          </form>
        </div>

        {/* History Lists */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-[2rem] bg-[#1C1814] border border-[#F97316]/20 p-5 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#FAF6F0]">
              Recent Waste Entries
            </h3>
            {wasteRecords.map((w) => (
              <div
                key={w.id}
                className="rounded-2xl bg-[#120F0D] p-3.5 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-bold text-[#FAF6F0]">{w.itemName}</p>
                  <p className="text-xs text-[#B8AFA6] capitalize">
                    {w.reason.replace("_", " ")} • {w.recordedBy} •{" "}
                    {w.recordedAt}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#F43F5E]/20 text-[#FDA4AF] text-xs font-bold">
                  -{w.quantity} {w.unit}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-[2rem] bg-[#1C1814] border border-[#F97316]/20 p-5 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#FAF6F0]">
              Redistributed Surplus Entries
            </h3>
            {redistributionRecords.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl bg-[#120F0D] p-3.5 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-bold text-[#FAF6F0]">
                    {r.itemName} → {r.destination}
                  </p>
                  <p className="text-xs text-[#B8AFA6]">
                    {r.recordedBy} • {r.recordedAt}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#F97316]/25 text-[#FDE68A] text-xs font-bold">
                  +{r.quantity} {r.unit}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </KitchenShell>
  );
}
