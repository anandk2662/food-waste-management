"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  MapPin,
  QrCode,
  Sparkles,
  Timer,
} from "lucide-react";
import { StudentShell } from "@/components/student-shell";
import { DishArtwork } from "@/components/dish-artwork";
import {
  type BookingStatus,
  type BookingTokenDetail,
  useStudentStore,
} from "@/lib/student-store";

const STEPS: { key: BookingStatus; label: string; desc: string }[] = [
  { key: "ordered", label: "Ordered", desc: "Token locked & counted in batch" },
  { key: "preparing", label: "Preparing", desc: "Chef preparing your portion" },
  { key: "ready", label: "Ready", desc: "Warm on assigned counter rack" },
  { key: "collected", label: "Collected", desc: "QR verified • Enjoy meal" },
];

export default function PickupPage() {
  const { bookings, menuItems, fetchBookingToken } = useStudentStore();

  const liveBookings = bookings.filter((b) => b.status !== "cancelled");
  const [selectedId, setSelectedId] = useState<string>("");
  const [tokenDetail, setTokenDetail] = useState<BookingTokenDetail | null>(null);

  const activeBooking =
    liveBookings.find((b) => b.id === selectedId) ??
    liveBookings.find(
      (b) => b.status === "ready" || b.status === "preparing" || b.status === "ordered"
    ) ??
    liveBookings[0];

  useEffect(() => {
    if (!activeBooking) return;
    let cancelled = false;
    void fetchBookingToken(activeBooking.id).then((detail) => {
      if (!cancelled) setTokenDetail(detail);
    });
    return () => {
      cancelled = true;
    };
  }, [activeBooking, fetchBookingToken]);

  const currentStepIdx = activeBooking
    ? Math.max(
        0,
        STEPS.findIndex((s) => s.key === activeBooking.status)
      )
    : 0;

  const qrPayloadString = activeBooking
    ? tokenDetail && tokenDetail.booking_id === activeBooking.id
      ? tokenDetail.qr_payload
      : JSON.stringify({
          type: "FWR_PICKUP_TOKEN",
          token_code: activeBooking.tokenCode,
          booking_id: activeBooking.id,
          item_name: activeBooking.itemName,
          portion: activeBooking.portion,
          quantity: activeBooking.quantity,
          total_price: activeBooking.totalPrice,
          payment_mode: activeBooking.paymentMode,
          payment_status: activeBooking.paymentStatus,
          pickup_slot: activeBooking.pickupSlotLabel,
          counter: activeBooking.counter,
          rack_slot: activeBooking.rackSlot,
        })
    : "";

  const matchedItem = activeBooking
    ? menuItems.find((m) => m.id === activeBooking.itemId)
    : undefined;

  return (
    <StudentShell>
      <div className="space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F97316]">
            <QrCode className="w-3.5 h-3.5" />
            Digital Token &amp; Fast Pickup Pass
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF6F0] mt-0.5">
            Fast-Track Rack Collection
          </h2>
        </div>

        {!activeBooking ? (
          <div className="rounded-[2rem] bg-[#1C1814] border border-[#FAF6F0]/10 p-8 text-center space-y-3">
            <p className="font-display text-2xl font-bold text-[#FAF6F0]">
              No active pickup tokens
            </p>
            <Link
              href="/menu"
              className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-[#FAF6F0] text-[#0F0D0B] font-bold text-xs hover:bg-[#FDE68A]"
            >
              Pre-Order A Meal
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Digital QR Pass Card */}
            <div className="lg:col-span-5 rounded-[2.25rem] bg-gradient-to-br from-[#FAF6F0] via-[#FDE68A] to-[#F59E0B] text-[#0F0D0B] p-6 sm:p-7 space-y-5 shadow-2xl">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A3412]">
                    {activeBooking.mealType} PASS • {activeBooking.dateLabel}
                  </span>
                  <h3 className="font-display text-3xl font-bold mt-0.5">
                    {activeBooking.tokenCode}
                  </h3>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="rounded-full bg-[#0F0D0B] text-[#FDE68A] px-3 py-1 text-[11px] font-bold uppercase">
                    {activeBooking.status}
                  </span>
                  <span className="rounded-full bg-white/90 text-[#0F0D0B] px-2.5 py-0.5 text-[10px] font-bold">
                    {activeBooking.paymentStatus === "paid"
                      ? `Paid Online • ₹${activeBooking.totalPrice}`
                      : `Walk-in Due ₹${activeBooking.totalPrice}`}
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-5 flex flex-col items-center gap-3 shadow-inner">
                <div className="p-2 rounded-2xl border-2 border-dashed border-[#0F0D0B]/15 bg-white">
                  <QRCodeSVG
                    value={qrPayloadString}
                    size={168}
                    level="M"
                    fgColor="#0F0D0B"
                    bgColor="#FFFFFF"
                  />
                </div>
                <p className="text-[11px] font-semibold text-[#29221B] text-center">
                  Show QR at {activeBooking.counter} • Scan checks pre-paid booking &amp; order items
                </p>
              </div>

              {/* Payment & Order Summary */}
              <div className="rounded-2xl bg-[#0F0D0B]/10 p-3.5 text-xs font-medium text-[#0F0D0B] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <CreditCard className="w-3.5 h-3.5" />
                    Order Verification
                  </span>
                  <span className="font-bold">
                    {activeBooking.paymentStatus === "paid"
                      ? "PAID ONLINE"
                      : `₹${activeBooking.totalPrice} DUE`}
                  </span>
                </div>
                <p className="text-[11px] text-[#29221B]">
                  {activeBooking.itemName} ({activeBooking.portion}) ×{" "}
                  {activeBooking.quantity} — Total ₹{activeBooking.totalPrice}
                </p>
              </div>

              <div className="flex items-center gap-3.5 bg-white/70 rounded-2xl p-3.5">
                <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center shrink-0 overflow-hidden">
                  <DishArtwork
                    artwork={activeBooking.artwork}
                    imageUrl={matchedItem?.imageUrl}
                    alt={activeBooking.itemName}
                    className="w-12 h-12"
                  />
                </div>
                <div>
                  <h4 className="font-display text-lg font-bold leading-tight">
                    {activeBooking.itemName}
                  </h4>
                  <p className="text-xs font-semibold text-[#29221B]">
                    {activeBooking.portion} • Qty {activeBooking.quantity} •{" "}
                    {activeBooking.counter}
                    {activeBooking.rackSlot &&
                    activeBooking.rackSlot !== "Unassigned"
                      ? ` (${activeBooking.rackSlot})`
                      : ""}
                  </p>
                </div>
              </div>
            </div>

            {/* Live Progress + Queue Estimator */}
            <div className="lg:col-span-7 space-y-4">
              {liveBookings.length > 1 && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {liveBookings.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedId(b.id)}
                      className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        activeBooking.id === b.id
                          ? "bg-[#F97316] text-[#0F0D0B]"
                          : "bg-[#1C1814] text-[#B8AFA6] hover:text-[#FAF6F0]"
                      }`}
                    >
                      {b.tokenCode} • {b.itemName}
                    </button>
                  ))}
                </div>
              )}

              <div className="rounded-[2rem] bg-[#1C1814] border border-[#FAF6F0]/10 p-5 sm:p-6 space-y-5 shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#F97316]">
                      Live Kitchen &amp; Queue Status
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#FAF6F0] mt-0.5">
                      Pickup Slot: {activeBooking.pickupSlotLabel}
                    </h3>
                  </div>

                  {activeBooking.status !== "collected" ? (
                    <div className="rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/10 px-4 py-2.5 flex items-center gap-3">
                      <Timer className="w-5 h-5 text-[#F59E0B]" />
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#B8AFA6]">
                          Est. Counter Wait
                        </p>
                        <p className="font-display text-lg font-bold text-[#FAF6F0]">
                          {activeBooking.estWaitMins ?? 2} mins • Queue #
                          {activeBooking.queuePosition ?? 1}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#38BDF8]/15 px-4 py-2.5 flex items-center gap-2 text-[#7DD3FC] text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      Redeemed at {activeBooking.redeemedAt}
                    </div>
                  )}
                </div>

                {/* Stepper */}
                <div className="space-y-3">
                  {STEPS.map((step, idx) => {
                    const done = idx <= currentStepIdx;
                    const isCurrent = idx === currentStepIdx;
                    return (
                      <div
                        key={step.key}
                        className={`rounded-2xl p-3.5 border flex items-center gap-3.5 transition-colors ${
                          isCurrent
                            ? "bg-[#29221B] border-[#F97316]/60"
                            : done
                            ? "bg-[#120F0D] border-[#F59E0B]/30"
                            : "bg-[#120F0D]/40 border-[#FAF6F0]/5 opacity-60"
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            done
                              ? "bg-[#F97316] text-[#0F0D0B]"
                              : "bg-[#1C1814] text-[#78716C]"
                          }`}
                        >
                          {done ? "✓" : idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-display text-base font-bold text-[#FAF6F0]">
                            {step.label}
                          </p>
                          <p className="text-xs text-[#B8AFA6]">{step.desc}</p>
                        </div>
                        {isCurrent && activeBooking.status === "preparing" && (
                          <ChefHat className="w-4 h-4 text-[#F59E0B] animate-pulse shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 text-xs text-[#B8AFA6]">
                    <MapPin className="w-3.5 h-3.5 text-[#F97316]" />
                    {activeBooking.counter} •{" "}
                    {activeBooking.rackSlot &&
                    activeBooking.rackSlot !== "Unassigned"
                      ? activeBooking.rackSlot
                      : "Rack assigned when ready"}
                  </div>

                  {activeBooking.status === "collected" ? (
                    <Link
                      href="/feedback"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0] text-[#0F0D0B] px-4 py-2 text-xs font-bold hover:bg-[#FDE68A]"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Rate Meal &amp; Portion
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#B8AFA6]">
                      <Clock className="w-3.5 h-3.5 text-[#F59E0B]" />
                      Counter staff scans your QR code on arrival
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
}
