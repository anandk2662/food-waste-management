"use client";

import React from "react";
import { Banknote, Check, ShieldAlert, Smartphone } from "lucide-react";
import type { PaymentMode } from "@/lib/student-store";

export function PaymentModePicker({
  value,
  onChange,
  totalAmount,
}: {
  value: PaymentMode;
  onChange: (mode: PaymentMode) => void;
  totalAmount: number;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#9CB092]">
          Pre-Order Payment Mode
        </span>
        <span className="text-[11px] font-semibold text-[#90A955]">
          Pre-paid ₹{totalAmount} • Zero prank guarantee
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onChange("online")}
          className={`rounded-2xl p-3 text-left border transition-all cursor-pointer ${
            value === "online"
              ? "bg-[#233F21] border-[#90A955] text-white shadow-md"
              : "bg-[#162A17] border-[#90A955]/15 text-[#B5C6AC]"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Smartphone className="w-4 h-4 text-[#E9F4A3]" />
              Online (UPI / Wallet)
            </span>
            {value === "online" && (
              <span className="w-4 h-4 rounded-full bg-[#90A955] text-[#0D1B0E] flex items-center justify-center">
                <Check className="w-3 h-3" />
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#C9D89D] mt-1 leading-snug">
            Instant ₹{totalAmount} pre-payment unlocks express QR rack pickup
          </p>
        </button>

        <div
          aria-disabled="true"
          className="rounded-2xl p-3 text-left border border-[#E87A64]/20 bg-[#122213] text-[#7D9175] opacity-75 cursor-not-allowed"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9CB092]">
              <Banknote className="w-4 h-4" />
              Pay at Counter
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E87A64]/15 text-[#E87A64] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
              <ShieldAlert className="w-2.5 h-2.5" />
              Walk-in Only
            </span>
          </div>
          <p className="text-[11px] text-[#7D9175] mt-1 leading-snug">
            Disabled on advance pre-orders to prevent fake / no-show bookings
          </p>
        </div>
      </div>
    </div>
  );
}
