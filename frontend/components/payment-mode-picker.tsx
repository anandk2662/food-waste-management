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
        <span className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
          Pre-Order Payment Mode
        </span>
        <span className="text-[11px] font-semibold text-[#F59E0B]">
          Pre-paid ₹{totalAmount} • Zero prank guarantee
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onChange("online")}
          className={`rounded-2xl p-3 text-left border transition-all cursor-pointer ${
            value === "online"
              ? "bg-[#202024] border-[#F97316] text-white shadow-md"
              : "bg-[#111114] border-white/10 text-[#A1A1AA]"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Smartphone className="w-4 h-4 text-[#F97316]" />
              Online (UPI / Wallet)
            </span>
            {value === "online" && (
              <span className="w-4 h-4 rounded-full bg-[#F97316] text-[#09090B] flex items-center justify-center">
                <Check className="w-3 h-3" />
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#E4E4E7] mt-1 leading-snug">
            Instant ₹{totalAmount} pre-payment unlocks express QR rack pickup
          </p>
        </button>

        <div
          aria-disabled="true"
          className="rounded-2xl p-3 text-left border border-[#F43F5E]/20 bg-[#14110E] text-[#71717A] opacity-75 cursor-not-allowed"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A1A1AA]">
              <Banknote className="w-4 h-4" />
              Pay at Counter
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F43F5E]/15 text-[#FDA4AF] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
              <ShieldAlert className="w-2.5 h-2.5" />
              Walk-in Only
            </span>
          </div>
          <p className="text-[11px] text-[#71717A] mt-1 leading-snug">
            Disabled on advance pre-orders to prevent fake / no-show bookings
          </p>
        </div>
      </div>
    </div>
  );
}
