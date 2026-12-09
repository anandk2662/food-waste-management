"use client";

import React from "react";
import { Banknote, Check, Lock, Smartphone } from "lucide-react";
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
          Payment Mode
        </span>
        <span className="text-[11px] font-semibold text-[#90A955]">
          Choose how to settle ₹{totalAmount}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onChange("pay_at_counter")}
          className={`rounded-2xl p-3 text-left border transition-all cursor-pointer ${
            value === "pay_at_counter"
              ? "bg-[#233F21] border-[#90A955] text-white shadow-md"
              : "bg-[#162A17] border-[#90A955]/15 text-[#B5C6AC]"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Banknote className="w-4 h-4 text-[#E9F4A3]" />
              Pay at Counter
            </span>
            {value === "pay_at_counter" && (
              <span className="w-4 h-4 rounded-full bg-[#90A955] text-[#0D1B0E] flex items-center justify-center">
                <Check className="w-3 h-3" />
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#C9D89D] mt-1 leading-snug">
            Show your QR token with meal details &amp; pay ₹{totalAmount} at pickup
          </p>
        </button>

        <div
          aria-disabled="true"
          className="rounded-2xl p-3 text-left border border-[#90A955]/15 bg-[#122213] text-[#7D9175] opacity-80 cursor-not-allowed"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Smartphone className="w-4 h-4" />
              Online (UPI / Card)
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E9F4A3]/15 text-[#E9F4A3] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
              <Lock className="w-2.5 h-2.5" />
              Coming Soon
            </span>
          </div>
          <p className="text-[11px] text-[#7D9175] mt-1 leading-snug">
            Direct instant payment for pre-paid express rack pickup
          </p>
        </div>
      </div>
    </div>
  );
}
