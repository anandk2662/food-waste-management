"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Ban,
  CalendarCheck2,
  Clock,
  Loader2,
  MessageSquareHeart,
  QrCode,
} from "lucide-react";
import { StudentShell } from "@/components/student-shell";
import { DishArtwork } from "@/components/dish-artwork";
import { useStudentStore } from "@/lib/student-store";
import { ApiError } from "@/lib/api/client";
import { useToast } from "@/components/toast-provider";

export default function BookingsPage() {
  const { bookings, cancelBooking } = useStudentStore();
  const toast = useToast();
  const [tab, setTab] = useState<"active" | "history">("active");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const filtered = bookings.filter((b) =>
    tab === "active"
      ? b.status === "ordered" || b.status === "preparing" || b.status === "ready"
      : b.status === "collected" || b.status === "cancelled"
  );

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    try {
      await cancelBooking(id);
      toast.success("Booking cancelled and token invalidated.", "Cancelled");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not cancel booking.",
        "Cancellation Failed"
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#90A955]">
              <CalendarCheck2 className="w-3.5 h-3.5" />
              Pre-Orders & History
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-0.5">
              My Meal Bookings
            </h2>
          </div>

          <div className="inline-flex rounded-full bg-[#162A17] border border-[#90A955]/20 p-1 self-start">
            {(["active", "history"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-5 py-1.5 rounded-full text-xs font-bold capitalize transition-colors cursor-pointer ${
                  tab === t
                    ? "bg-[#90A955] text-[#0D1B0E]"
                    : "text-[#9CB092] hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-8 text-center space-y-3">
            <p className="font-display text-2xl font-bold text-white">
              No {tab} bookings
            </p>
            <p className="text-sm text-[#9CB092]">
              Pre-order from today&apos;s menu to reserve your meal before cutoff.
            </p>
            <Link
              href="/menu"
              className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-white text-[#132613] font-bold text-xs hover:bg-[#E9F4A3]"
            >
              Explore Menu
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((b) => {
              const statusPill =
                b.status === "ready"
                  ? "bg-[#E9F4A3] text-[#132613]"
                  : b.status === "collected"
                  ? "bg-[#90A955]/25 text-[#C6DC76]"
                  : b.status === "cancelled"
                  ? "bg-[#E87A64]/20 text-[#E87A64]"
                  : "bg-[#233F21] text-white";

              return (
                <div
                  key={b.id}
                  className="rounded-[1.75rem] bg-[#162A17] border border-[#90A955]/20 p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="w-16 h-16 rounded-2xl bg-[#CFE1CE] flex items-center justify-center shrink-0">
                        <DishArtwork artwork={b.artwork} className="w-14 h-14" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusPill}`}
                          >
                            {b.status}
                          </span>
                          <span className="text-[11px] font-mono text-[#90A955]">
                            {b.tokenCode}
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-white mt-1">
                          {b.itemName}
                        </h3>
                        <p className="text-xs text-[#9CB092]">
                          {b.portion} • Qty {b.quantity} • ₹{b.totalPrice}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#0D1B0E] p-3 text-xs text-[#B5C6AC] flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#90A955]" />
                      {b.dateLabel} • {b.pickupSlotLabel}
                    </span>
                    <span className="font-semibold text-white">{b.counter}</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {(b.status === "ordered" ||
                      b.status === "preparing" ||
                      b.status === "ready") && (
                      <>
                        <Link
                          href="/pickup"
                          className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#132613] px-4 py-2 text-xs font-bold hover:bg-[#E9F4A3]"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          View QR Token
                        </Link>
                        {b.canCancel && (
                          <button
                            type="button"
                            disabled={cancellingId === b.id}
                            onClick={() => void handleCancel(b.id)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#E87A64]/15 text-[#E87A64] hover:bg-[#E87A64]/25 px-4 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {cancellingId === b.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Ban className="w-3.5 h-3.5" />
                            )}
                            Cancel (before {b.cutoffAt})
                          </button>
                        )}
                      </>
                    )}

                    {b.status === "collected" && !b.feedbackSubmitted && (
                      <Link
                        href="/feedback"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#90A955] text-[#0D1B0E] px-4 py-2 text-xs font-bold hover:bg-[#E9F4A3]"
                      >
                        <MessageSquareHeart className="w-3.5 h-3.5" />
                        Leave Feedback
                      </Link>
                    )}

                    {b.status === "collected" && b.feedbackSubmitted && (
                      <span className="text-xs font-semibold text-[#90A955]">
                        ✓ Feedback submitted
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </StudentShell>
  );
}
