"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  QrCode,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import {
  type Booking,
  type PaymentMode,
  getPortionPrice,
  useStudentStore,
} from "@/lib/student-store";
import { DishArtwork } from "@/components/dish-artwork";
import { PaymentModePicker } from "@/components/payment-mode-picker";
import { ApiError } from "@/lib/api/client";
import { useToast } from "@/components/toast-provider";

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartItemQty,
    removeFromCart,
    clearCart,
    checkoutCart,
  } = useStudentStore();
  const toast = useToast();
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("online");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrders, setConfirmedOrders] = useState<Booking[] | null>(null);

  if (!cartOpen) return null;

  const totalItems = cart.reduce((sum, line) => sum + line.quantity, 0);
  const totalAmount = cart.reduce(
    (sum, line) =>
      sum +
      getPortionPrice(
        line.item.price,
        line.portion,
        line.item.surplusDiscountPct
      ) *
        line.quantity,
    0
  );

  const handleClose = () => {
    setConfirmedOrders(null);
    setCartOpen(false);
  };

  const handleCheckout = async () => {
    setSubmitting(true);
    try {
      const created = await checkoutCart(paymentMode);
      setConfirmedOrders(created);
      toast.success(
        `${created.length} pre-order(s) confirmed! QR tokens ready.`,
        "Cart Checked Out"
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not check out cart.",
        "Checkout Failed"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-md bg-[#0D1B0E] border-l border-[#90A955]/25 h-full flex flex-col justify-between shadow-2xl">
        {/* Header */}
        <div className="p-5 border-b border-[#90A955]/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-full bg-[#90A955] text-[#0D1B0E] flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold text-white leading-none">
                Meal Cart ({totalItems})
              </h2>
              <p className="text-xs text-[#9CB092] mt-0.5">
                Pre-order multiple dishes before cutoff
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close cart"
            className="w-9 h-9 rounded-full bg-[#162A17] text-white flex items-center justify-center hover:bg-[#233F21] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {confirmedOrders ? (
            <div className="rounded-3xl bg-[#162A17] border border-[#90A955]/30 p-5 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-[#90A955] mx-auto" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#90A955]">
                  Pre-Orders Confirmed
                </p>
                <h3 className="font-display text-2xl font-bold text-white mt-1">
                  {confirmedOrders.length} QR Token(s) Issued
                </h3>
              </div>

              <div className="space-y-2 text-left">
                {confirmedOrders.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl bg-[#0D1B0E] border border-[#90A955]/15 p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-[#E9F4A3]">
                        {b.tokenCode}
                      </p>
                      <p className="text-white font-semibold">
                        {b.quantity}x {b.itemName} ({b.portion})
                      </p>
                      <p className="text-[#9CB092]">
                        {b.pickupSlotLabel} • {b.counter}
                      </p>
                    </div>
                    <span className="font-display text-base font-bold text-[#90A955]">
                      ₹{b.totalPrice}
                    </span>
                  </div>
                ))}
              </div>

              <Link
                href="/pickup"
                onClick={handleClose}
                className="w-full h-12 rounded-full bg-white text-[#132613] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#E9F4A3]"
              >
                <QrCode className="w-4 h-4" />
                Open Pre-Paid QR Passes
              </Link>
            </div>
          ) : cart.length === 0 ? (
            <div className="rounded-3xl bg-[#162A17] border border-[#90A955]/20 p-8 text-center space-y-3 my-8">
              <ShoppingCart className="w-9 h-9 text-[#90A955] mx-auto opacity-75" />
              <h3 className="font-display text-2xl font-bold text-white">
                Your meal cart is empty
              </h3>
              <p className="text-xs text-[#9CB092]">
                Tap any dish on Dashboard or Menu and press &ldquo;Add to Cart&rdquo; to combine multiple dishes.
              </p>
              <Link
                href="/menu"
                onClick={handleClose}
                className="inline-flex h-10 px-5 rounded-full bg-white text-[#132613] font-bold text-xs items-center hover:bg-[#E9F4A3]"
              >
                Browse Menu
              </Link>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#9CB092]">
                  {cart.length} item(s) ready
                </span>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-bold text-[#E87A64] hover:underline cursor-pointer"
                >
                  Clear Cart
                </button>
              </div>

              <div className="space-y-3">
                {cart.map((line) => {
                  const unitPrice = getPortionPrice(
                    line.item.price,
                    line.portion,
                    line.item.surplusDiscountPct
                  );
                  return (
                    <div
                      key={line.id}
                      className="rounded-2xl bg-[#162A17] border border-[#90A955]/20 p-3.5 flex gap-3 items-center"
                    >
                      <div
                        style={{ backgroundColor: line.item.cardBg }}
                        className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden"
                      >
                        <DishArtwork
                          artwork={line.item.artwork}
                          imageUrl={line.item.imageUrl}
                          alt={line.item.name}
                          className="w-14 h-14"
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-display text-lg font-bold text-white leading-tight truncate">
                            {line.item.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => removeFromCart(line.id)}
                            aria-label={`Remove ${line.item.name}`}
                            className="text-[#E87A64] hover:text-white cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <p className="text-[11px] text-[#9CB092]">
                          {line.portion} • {line.slot.windowStart} • {line.slot.counter}
                        </p>

                        <div className="flex items-center justify-between pt-1">
                          <div className="inline-flex items-center gap-2 rounded-full bg-[#0D1B0E] px-2 py-0.5 border border-[#90A955]/20">
                            <button
                              type="button"
                              onClick={() => updateCartItemQty(line.id, -1)}
                              className="w-6 h-6 rounded-full flex items-center justify-center text-white hover:text-[#E9F4A3] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-bold text-white">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartItemQty(line.id, 1)}
                              className="w-6 h-6 rounded-full flex items-center justify-center text-white hover:text-[#E9F4A3] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="font-display text-lg font-bold text-[#90A955]">
                            ₹{unitPrice * line.quantity}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2">
                <PaymentModePicker
                  value={paymentMode}
                  onChange={setPaymentMode}
                  totalAmount={totalAmount}
                />
              </div>
            </>
          )}
        </div>

        {/* Footer Checkout Bar */}
        {!confirmedOrders && cart.length > 0 && (
          <div className="p-5 border-t border-[#90A955]/15 bg-[#112212] space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#9CB092] font-semibold">Total Payable</span>
              <span className="font-display text-2xl font-bold text-[#E9F4A3]">
                ₹{totalAmount}
              </span>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleCheckout}
              className="w-full h-13 rounded-full bg-white text-[#132613] font-bold text-sm hover:bg-[#E9F4A3] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-xl"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Confirming Pre-Orders...</span>
                </>
              ) : (
                `Confirm Pre-Order (${totalItems}) • ₹${totalAmount}`
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
