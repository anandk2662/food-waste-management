"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  Banknote,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  Sparkles,
  Utensils,
} from "lucide-react";
import { StudentShell } from "@/components/student-shell";
import { DishArtwork } from "@/components/dish-artwork";
import {
  type BookingStatus,
  type BookingTokenDetail,
  useStudentStore,
} from "@/lib/student-store";

const STEPS: { key: BookingStatus; label: string }[] = [
  { key: "ordered", label: "Ordered" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready" },
  { key: "collected", label: "Collected" },
];

export default function PickupTokenPage() {
  const {
    bookings,
    advanceBookingStatus,
    fetchBookingToken,
    isLiveBackend,
  } = useStudentStore();
  const activeBookings = bookings.filter((b) => b.status !== "cancelled");
  const [selectedId, setSelectedId] = useState<string>(
    activeBookings[0]?.id ?? ""
  );
  const [tokenDetail, setTokenDetail] = useState<BookingTokenDetail | null>(
    null
  );

  const currentBooking =
    activeBookings.find((b) => b.id === selectedId) ?? activeBookings[0];

  useEffect(() => {
    let active = true;
    if (!currentBooking || !isLiveBackend) {
      return () => {
        active = false;
      };
    }
    void fetchBookingToken(currentBooking.id).then((res) => {
      if (active) setTokenDetail(res);
    });
    return () => {
      active = false;
    };
  }, [currentBooking, fetchBookingToken, isLiveBackend]);

  const activeTokenDetail =
    isLiveBackend && tokenDetail?.booking_id === currentBooking?.id
      ? tokenDetail
      : null;

  const activeStepIdx = currentBooking
    ? STEPS.findIndex((s) => s.key === currentBooking.status)
    : -1;

  const qrSeed = activeTokenDetail?.qr_payload ?? currentBooking?.tokenCode ?? "";

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#90A955]">
              <QrCode className="w-3.5 h-3.5" />
              Digital Token & Queue Status
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-0.5">
              Fast Pickup Pass
            </h2>
          </div>

          {activeBookings.length > 1 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {activeBookings.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    currentBooking?.id === b.id
                      ? "bg-[#90A955] text-[#0D1B0E] border-[#90A955]"
                      : "bg-[#162A17] text-[#B5C6AC] border-[#90A955]/20"
                  }`}
                >
                  {b.tokenCode}
                </button>
              ))}
            </div>
          )}
        </div>

        {!currentBooking ? (
          <div className="rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-8 text-center space-y-4">
            <Utensils className="w-10 h-10 text-[#90A955] mx-auto" />
            <h3 className="font-display text-2xl font-bold text-white">
              No active meal token
            </h3>
            <p className="text-sm text-[#9CB092] max-w-sm mx-auto">
              Pre-order a meal from today&apos;s menu to receive your digital QR
              token and skip the counter queue.
            </p>
            <Link
              href="/menu"
              className="inline-flex items-center justify-center h-12 px-6 rounded-full bg-white text-[#132613] font-bold text-sm hover:bg-[#E9F4A3]"
            >
              Browse Today&apos;s Menu
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* QR Pass Card */}
            <div className="lg:col-span-5 rounded-[2rem] bg-gradient-to-b from-[#90A955] to-[#6E8B3D] text-[#132613] p-6 text-center shadow-2xl space-y-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span className="px-3 py-1 rounded-full bg-[#132613] text-[#E9F4A3]">
                  {currentBooking.counter}
                </span>
                <span className="px-3 py-1 rounded-full bg-white/80 text-[#132613]">
                  {activeTokenDetail?.token_status ?? currentBooking.status}
                </span>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#132613]/75">
                  {(activeTokenDetail?.payment_status ?? currentBooking.paymentStatus) === "paid"
                    ? "Pre-Paid • Show at Pickup Counter"
                    : `Pay ₹${activeTokenDetail?.total_price ?? currentBooking.totalPrice} at Counter • Show QR`}
                </p>
                <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-0.5">
                  {currentBooking.tokenCode}
                </h3>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#132613] text-[#E9F4A3] px-3.5 py-1 text-xs font-bold">
                  <Banknote className="w-3.5 h-3.5 text-[#90A955]" />
                  {(activeTokenDetail?.payment_status ?? currentBooking.paymentStatus) === "paid"
                    ? `Paid • ₹${activeTokenDetail?.total_price ?? currentBooking.totalPrice}`
                    : `Due at Counter • ₹${activeTokenDetail?.total_price ?? currentBooking.totalPrice}`}
                </span>
              </div>

              {/* QRCodeSVG generates a standards-compliant, scannable matrix.
                  The exact qr_payload is sent to the backend for redemption. */}
              <div className="p-4 rounded-3xl bg-white inline-block shadow-xl">
                <QRCodeSVG
                  value={qrSeed}
                  size={180}
                  level="M"
                  marginSize={2}
                  fgColor="#132613"
                  bgColor="#FFFFFF"
                />
              </div>

              <div className="rounded-2xl bg-[#132613]/10 p-3.5 text-left space-y-1.5">
                <div className="flex justify-between text-xs gap-2">
                  <span className="font-medium text-[#132613]/75">Food Item</span>
                  <span className="font-bold text-right">
                    {currentBooking.quantity}x {currentBooking.itemName} (
                    {currentBooking.portion})
                  </span>
                </div>
                <div className="flex justify-between text-xs gap-2">
                  <span className="font-medium text-[#132613]/75">
                    Amount / Mode
                  </span>
                  <span className="font-bold text-right">
                    ₹{activeTokenDetail?.total_price ?? currentBooking.totalPrice} •{" "}
                    {(activeTokenDetail?.payment_status ?? currentBooking.paymentStatus) === "paid"
                      ? "Paid"
                      : "Pay at Counter"}
                  </span>
                </div>
                <div className="flex justify-between text-xs gap-2">
                  <span className="font-medium text-[#132613]/75">
                    Pickup Window
                  </span>
                  <span className="font-bold text-right">
                    {currentBooking.pickupSlotLabel}
                  </span>
                </div>
                <div className="flex justify-between text-xs pt-1 border-t border-[#132613]/10 gap-2">
                  <span className="font-medium text-[#132613]/75">
                    Rack/Shelf Box
                  </span>
                  <span className="font-bold text-right">
                    {activeTokenDetail?.rack_slot ?? currentBooking.rackSlot}
                  </span>
                </div>
              </div>
            </div>

            {/* Live Queue & Stepper Panel */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 sm:p-6 space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-2xl bg-[#E9F4A3] flex items-center justify-center shrink-0">
                      <DishArtwork
                        artwork={currentBooking.artwork}
                        className="w-14 h-14"
                      />
                    </div>
                    <div>
                      <p className="text-xs text-[#90A955] font-bold uppercase tracking-wider">
                        {currentBooking.menuTitle}
                      </p>
                      <h4 className="font-display text-2xl font-bold text-white">
                        {currentBooking.itemName}
                      </h4>
                      <p className="text-xs text-[#9CB092]">
                        {currentBooking.portion} Portion • Qty{" "}
                        {currentBooking.quantity}
                      </p>
                    </div>
                  </div>

                  {currentBooking.status !== "collected" && (
                    <div className="text-right">
                      <p className="font-display text-2xl font-bold text-[#E9F4A3]">
                        #{currentBooking.queuePosition ?? 1}
                      </p>
                      <p className="text-[11px] text-[#9CB092]">in queue</p>
                    </div>
                  )}
                </div>

                {/* Progress Stepper */}
                <div className="grid grid-cols-4 gap-2">
                  {STEPS.map((step, idx) => {
                    const completed = idx <= activeStepIdx;
                    const current = idx === activeStepIdx;
                    return (
                      <div key={step.key} className="space-y-2">
                        <div
                          className={`h-2 rounded-full transition-all ${
                            completed ? "bg-[#90A955]" : "bg-[#233F21]"
                          } ${current ? "ring-2 ring-[#E9F4A3]/60" : ""}`}
                        />
                        <div className="flex items-center gap-1">
                          {completed && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#90A955] shrink-0" />
                          )}
                          <span
                            className={`text-[11px] font-bold ${
                              completed ? "text-white" : "text-[#6D8166]"
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Queue Metadata */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#0D1B0E] border border-[#90A955]/15 p-3.5 flex items-center gap-3">
                    <Clock className="w-5 h-5 text-[#90A955] shrink-0" />
                    <div>
                      <p className="text-[11px] text-[#9CB092]">
                        Estimated Wait
                      </p>
                      <p className="font-display text-lg font-bold text-white">
                        {currentBooking.status === "collected"
                          ? "Collected"
                          : `${currentBooking.estWaitMins ?? 2} mins`}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#0D1B0E] border border-[#90A955]/15 p-3.5 flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-[#E9F4A3] shrink-0" />
                    <div>
                      <p className="text-[11px] text-[#9CB092]">
                        Pickup Counter
                      </p>
                      <p className="font-display text-lg font-bold text-white">
                        {currentBooking.counter}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#90A955]/15">
                  {!isLiveBackend && currentBooking.status !== "collected" ? (
                    <button
                      type="button"
                      onClick={() => advanceBookingStatus(currentBooking.id)}
                      className="inline-flex items-center gap-2 rounded-full bg-[#233F21] hover:bg-[#90A955] text-[#E9F4A3] hover:text-[#0D1B0E] px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Simulate Next Kitchen Stage
                    </button>
                  ) : currentBooking.status === "collected" ? (
                    <Link
                      href="/feedback"
                      className="inline-flex items-center gap-2 rounded-full bg-white text-[#132613] px-5 py-2.5 text-xs font-bold hover:bg-[#E9F4A3]"
                    >
                      Rate This Meal →
                    </Link>
                  ) : (
                    <span className="text-xs text-[#9CB092]">
                      Live kitchen status updates automatically when staff scan
                      your token.
                    </span>
                  )}

                  <Link
                    href="/bookings"
                    className="text-xs font-semibold text-[#90A955] hover:text-[#E9F4A3]"
                  >
                    Manage all bookings
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
}
