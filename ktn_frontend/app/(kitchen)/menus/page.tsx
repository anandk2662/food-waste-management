"use client";

import React, { useState } from "react";
import { Clock, Plus, UtensilsCrossed, X } from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import { type MealPeriod, useKitchenStore } from "@/lib/kitchen-store";
import { useToast } from "@/components/toast-provider";

export default function MenusManagementPage() {
  const { menus, toggleMenuStatus, addMenu } = useKitchenStore();
  const toast = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [mealType, setMealType] = useState<MealPeriod>("lunch");
  const [openTime, setOpenTime] = useState("08:00 AM");
  const [closeTime, setCloseTime] = useState("11:15 AM");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await addMenu({ title: title.trim(), mealType, openTime, closeTime });
    if (!res.ok) {
      toast.error(res.error ?? "Could not create menu.", "Menu Not Created");
      return;
    }
    toast.success(
      "Tomorrow's menu created with dishes and pickup slots copied from the last one.",
      "Menu Created"
    );
    setTitle("");
    setShowCreate(false);
  };

  return (
    <KitchenShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#90A955]">
              <UtensilsCrossed className="w-3.5 h-3.5" />
              Admin & Kitchen Menu Controls
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-0.5">
              Meal Periods & Pickup Slots
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="h-11 px-5 rounded-full bg-white text-[#132613] font-bold text-xs inline-flex items-center gap-2 hover:bg-[#E9F4A3] cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" />
            Create Meal Menu
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {menus.map((m) => {
            const statusPill =
              m.status === "open"
                ? "bg-[#90A955] text-[#0D1B0E]"
                : m.status === "closing_soon"
                ? "bg-[#E9F4A3] text-[#132613]"
                : "bg-[#E87A64]/20 text-[#E87A64]";

            return (
              <div
                key={m.id}
                className="rounded-[1.75rem] bg-[#162A17] border border-[#90A955]/20 p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#90A955]">
                      {m.date} • {m.mealType}
                    </span>
                    <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                      {m.title}
                    </h3>
                    <p className="text-xs text-[#9CB092] flex items-center gap-1.5 mt-1">
                      <Clock className="w-3.5 h-3.5 text-[#90A955]" />
                      Pre-order: {m.openTime} – {m.closeTime} ({m.itemsCount}{" "}
                      items)
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleMenuStatus(m.id)}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-opacity hover:opacity-85 ${statusPill}`}
                    title="Click to close or reopen pre-orders"
                  >
                    {m.status.replace("_", " ")}
                  </button>
                </div>

                {/* Pickup Slot Capacity Bars */}
                <div className="space-y-2.5 pt-2 border-t border-[#90A955]/15">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#9CB092]">
                    Pickup Windows Capacity
                  </p>
                  {m.slots.map((slot) => {
                    const pct = Math.round((slot.booked / slot.capacity) * 100);
                    return (
                      <div key={slot.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-white font-semibold">
                            {slot.label}
                          </span>
                          <span className="text-[#90A955] font-mono">
                            {slot.booked}/{slot.capacity} ({pct}%)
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
              </div>
            );
          })}
        </div>

        {/* Create Menu Modal */}
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <form
              onSubmit={handleCreate}
              className="w-full max-w-md rounded-[2rem] bg-[#162A17] border border-[#90A955]/30 p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-bold text-white">
                  Create Next-Day Menu
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="w-9 h-9 rounded-full bg-[#0D1B0E] flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#9CB092] mb-1.5">
                  Menu Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Tomorrow Midday Harvest"
                  required
                  className="w-full h-11 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 px-4 text-sm text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#9CB092] mb-1.5">
                  Meal Period
                </label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealPeriod)}
                  className="w-full h-11 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 px-3 text-sm text-white focus:outline-none"
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="snacks">Snacks</option>
                  <option value="dinner">Dinner</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#9CB092] mb-1.5">
                    Opens At
                  </label>
                  <input
                    type="text"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className="w-full h-11 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 px-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#9CB092] mb-1.5">
                    Cutoff Time
                  </label>
                  <input
                    type="text"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className="w-full h-11 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 px-3 text-sm text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-12 rounded-full bg-white text-[#132613] font-bold text-sm hover:bg-[#E9F4A3] cursor-pointer"
              >
                Publish Menu
              </button>
            </form>
          </div>
        )}
      </div>
    </KitchenShell>
  );
}
