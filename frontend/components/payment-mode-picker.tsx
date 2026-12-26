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
        <span className="text-xs font-semibold uppercase tracking-wider text-[#B8AFA6]">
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
              ? "bg-[#29221B] border-[#F97316] text-[#FAF6F0] shadow-md"
              : "bg-[#161310] border-[#FAF6F0]/10 text-[#B8AFA6]"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Smartphone className="w-4 h-4 text-[#F97316]" />
              Online (UPI / Wallet)
            </span>
            {value === "online" && (
              <span className="w-4 h-4 rounded-full bg-[#F97316] text-[#0F0D0B] flex items-center justify-center">
                <Check className="w-3 h-3" />
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#D6CFC7] mt-1 leading-snug">
            Instant ₹{totalAmount} pre-payment unlocks express QR rack pickup
          </p>
        </button>

        <div
          aria-disabled="true"
          className="rounded-2xl p-3 text-left border border-[#F43F5E]/20 bg-[#14110E] text-[#78716C] opacity-75 cursor-not-allowed"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B8AFA6]">
              <Banknote className="w-4 h-4" />
              Pay at Counter
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F43F5E]/15 text-[#FDA4AF] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
              <ShieldAlert className="w-2.5 h-2.5" />
              Walk-in Only
            </span>
          </div>
          <p className="text-[11px] text-[#78716C] mt-1 leading-snug">
            Disabled on advance pre-orders to prevent fake / no-show bookings
          </p>
        </div>
      </div>
    </div>
  );
}
