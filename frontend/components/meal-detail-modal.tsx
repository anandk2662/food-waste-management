"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  Minus,
  Plus,
  QrCode,
  ShoppingCart,
  Sparkles,
  Star,
} from "lucide-react";
import {
  type PaymentMode,
  PortionSize,
  getPortionPrice,
  useStudentStore,
} from "@/lib/student-store";
import { DishArtwork } from "@/components/dish-artwork";
import { PaymentModePicker } from "@/components/payment-mode-picker";
import { ApiError } from "@/lib/api/client";
import { useToast } from "@/components/toast-provider";

export function MealDetailModal() {
  const {
    selectedItem,
    setSelectedItem,
    placeBooking,
    addToCart,
    setCartOpen,
    pickupSlots,
  } = useStudentStore();
  const toast = useToast();
  const [portion, setPortion] = useState<PortionSize>("Regular");
  const [quantity, setQuantity] = useState(1);
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [choiceNotes, setChoiceNotes] = useState("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("online");
  const [confirmedToken, setConfirmedToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!selectedItem) return null;

  const menuSlots = pickupSlots.filter((s) => s.menuId === selectedItem.menuId);
  const availableSlots =
    menuSlots.length > 0 ? menuSlots : pickupSlots.slice(0, 3);
  const activeSlot =
    availableSlots.find((s) => s.id === selectedSlotId) ?? availableSlots[0];

  const activePortion = selectedItem.portions.includes(portion)
    ? portion
    : selectedItem.portions[0];

  const unitPrice = getPortionPrice(
    selectedItem.price,
    activePortion,
    selectedItem.surplusDiscountPct
  );
  const totalPrice = unitPrice * quantity;
  const counterUnitPrice = getPortionPrice(
    selectedItem.counterPrice,
    activePortion
  );

  const isClosed =
    !selectedItem.isAvailable ||
    selectedItem.remainingPreorderQuota === 0 ||
    !selectedItem.orderableInAdvance;

  const handleClose = () => {
    setConfirmedToken(null);
    setQuantity(1);
    setPortion("Regular");
    setSelectedSlotId("");
    setChoiceNotes("");
    setPaymentMode("online");
    setSelectedItem(null);
  };

  const handleAddToCart = () => {
    if (isClosed || !activeSlot) return;
    addToCart({
      item: selectedItem,
      portion: activePortion,
      quantity,
      slot: activeSlot,
      choiceNotes: choiceNotes.trim(),
    });
    toast.success(
      `Added ${quantity}x ${selectedItem.name} (${activePortion}) to cart.`,
      "Added to Cart"
    );
    handleClose();
    setCartOpen(true);
  };

  const handleOrder = async () => {
    if (isClosed || !activeSlot) return;
    setSubmitting(true);
    try {
      const created = await placeBooking({
        item: selectedItem,
        portion: activePortion,
        quantity,
        slot: activeSlot,
        choiceNotes: choiceNotes.trim(),
        paymentMode,
      });
      setConfirmedToken(created.tokenCode);
      toast.success(
        `Token ${created.tokenCode} issued • Pre-paid ₹${created.totalPrice}`,
        "Pre-Order Confirmed"
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Unable to place pre-order. Please try again.",
        "Pre-Order Failed"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4">
      <div className="w-full max-w-md sm:max-w-lg max-h-[94vh] overflow-y-auto rounded-t-[2rem] sm:rounded-[2rem] bg-[#0D1B0E] border border-[#90A955]/25 shadow-2xl overflow-hidden flex flex-col">
        {/* Top Hero Backdrop */}
        <div className="relative bg-[#90A955] pt-5 pb-6 px-5 flex flex-col items-center justify-center overflow-hidden min-h-[250px] sm:min-h-[270px]">
          <div
            aria-hidden
            className="pointer-events-none select-none absolute inset-0 flex flex-col items-center justify-center overflow-hidden opacity-20"
          >
            <span className="font-display text-[7.5rem] leading-[0.82] font-bold uppercase text-[#132613] tracking-tighter">
              {selectedItem.watermark}
            </span>
            <span className="font-display text-[7.5rem] leading-[0.82] font-bold uppercase text-[#132613] tracking-tighter">
              {selectedItem.watermark}
            </span>
          </div>

          <div className="relative z-10 w-full flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={handleClose}
              aria-label="Back to menu"
              className="w-11 h-11 rounded-full bg-[#132613] text-white flex items-center justify-center hover:bg-[#192F1A] transition-colors shadow-lg cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <span className="rounded-full bg-[#132613]/85 text-[#E9F4A3] px-3.5 py-1.5 text-xs font-semibold backdrop-blur-sm">
              {isClosed
                ? "Pre-order Closed"
                : `${selectedItem.remainingPreorderQuota} ${selectedItem.unit}s left`}
            </span>
          </div>

          <div className="relative z-10 my-1 drop-shadow-[0_18px_28px_rgba(13,27,14,0.35)]">
            <DishArtwork
              artwork={selectedItem.artwork}
              imageUrl={selectedItem.imageUrl}
              alt={selectedItem.name}
              className="w-44 h-44 sm:w-48 sm:h-48"
            />
          </div>
        </div>

        {/* Bottom Dark Details Sheet */}
        {confirmedToken ? (
          <div className="p-6 space-y-5 text-center">
            <div className="w-14 h-14 rounded-full bg-[#90A955]/20 text-[#E9F4A3] mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-[#90A955]" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-[#90A955] font-bold">
                Pre-Order Confirmed
              </p>
              <h3 className="font-display text-3xl font-bold text-white mt-1">
                {confirmedToken}
              </h3>
              <p className="text-sm text-[#9CB092] mt-1">
                {quantity}x {selectedItem.name} ({activePortion}) •{" "}
                {activeSlot?.label}
              </p>
            </div>

            <div className="rounded-2xl bg-[#162A17] border border-[#90A955]/25 p-4 text-left space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#9CB092]">Pickup Counter</span>
                <span className="font-semibold text-white">
                  {activeSlot?.counter}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#9CB092]">Payment Status</span>
                <span className="font-semibold text-[#E9F4A3]">
                  Pre-Paid ₹{totalPrice} • Show QR at rack pickup
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#9CB092]">Kitchen Demand Signal</span>
                <span className="font-semibold text-[#90A955]">
                  Logged • Helps prevent waste
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/pickup"
                onClick={handleClose}
                className="flex-1 h-13 rounded-full bg-white text-[#132613] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#E9F4A3] transition-colors"
              >
                <QrCode className="w-4 h-4" />
                View Digital Token & QR
              </Link>
              <button
                type="button"
                onClick={handleClose}
                className="h-13 px-6 rounded-full bg-[#192F1A] text-[#F4F7EF] font-semibold text-sm hover:bg-[#233F21] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="w-6 h-6 rounded-full bg-[#90A955] text-[#0D1B0E] flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-xs font-semibold text-[#D6E2CF]">
                    {selectedItem.subtitle}
                  </span>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight leading-none">
                  {selectedItem.name}
                </h2>
              </div>

              <div className="text-right shrink-0">
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#90A955] leading-none">
                  ₹{totalPrice}
                </p>
                <p className="text-xs text-[#9CB092] line-through mt-1">
                  ₹{counterUnitPrice * quantity} counter
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#162A17] border border-[#90A955]/15 p-3.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-xl font-bold text-white">
                    {selectedItem.rating}/5
                  </span>
                  <div className="flex items-center gap-0.5 text-[#E9F4A3]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-3 h-3 fill-[#E9F4A3] text-[#E9F4A3]"
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[#9CB092] mt-0.5">
                  {selectedItem.reviewCount} reviews
                </p>
              </div>

              <div className="rounded-2xl bg-[#162A17] border border-[#90A955]/15 p-3.5">
                <p className="font-display text-xl font-bold text-white">
                  {selectedItem.prepTag}
                </p>
                <p className="text-xs text-[#90A955] mt-0.5">
                  {selectedItem.wasteSavedPct}% collected •{" "}
                  {selectedItem.calories} kcal
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#9CB092]">
                  Portion Size
                </span>
                <span className="text-xs text-[#90A955]">
                  Right-sizing cuts plate waste
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {(["Half", "Regular", "Large"] as PortionSize[]).map((size) => {
                  const available = selectedItem.portions.includes(size);
                  const active = activePortion === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!available}
                      onClick={() => setPortion(size)}
                      className={`h-11 rounded-full text-sm font-bold transition-all cursor-pointer ${
                        !available
                          ? "bg-[#162A17]/40 text-[#5C6E56] cursor-not-allowed"
                          : active
                          ? "bg-[#90A955] text-[#0D1B0E] shadow-md"
                          : "bg-[#162A17] text-[#F4F7EF] hover:bg-[#233F21]"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092] mb-2">
                  Pickup Window
                </label>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {availableSlots.map((slot) => {
                    const selected = activeSlot?.id === slot.id;
                    const spotsLeft = Math.max(0, slot.capacity - slot.booked);
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setSelectedSlotId(slot.id)}
                        className={`shrink-0 rounded-2xl px-3 py-2 text-left border transition-colors cursor-pointer ${
                          selected
                            ? "bg-[#233F21] border-[#90A955] text-white"
                            : "bg-[#162A17] border-[#90A955]/15 text-[#9CB092] hover:text-white"
                        }`}
                      >
                        <div className="flex items-center gap-1 text-xs font-bold">
                          <Clock className="w-3 h-3 text-[#90A955]" />
                          {slot.windowStart}
                        </div>
                        <p className="text-[10px] mt-0.5">
                          {spotsLeft} slots • {slot.counter}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092] mb-2">
                  Qty
                </span>
                <div className="h-11 rounded-full bg-[#162A17] border border-[#90A955]/20 flex items-center justify-between px-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-7 h-7 rounded-full bg-[#233F21] flex items-center justify-center text-white hover:bg-[#90A955] hover:text-[#0D1B0E] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-display font-bold text-base text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(5, q + 1))}
                    className="w-7 h-7 rounded-full bg-[#233F21] flex items-center justify-center text-white hover:bg-[#90A955] hover:text-[#0D1B0E] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#B7C7B0] leading-relaxed">
              {selectedItem.description}
            </p>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#9CB092] mb-1.5">
                Prep Note (Optional)
              </label>
              <input
                type="text"
                value={choiceNotes}
                onChange={(e) => setChoiceNotes(e.target.value)}
                maxLength={250}
                placeholder="e.g. Less spicy, no onions, extra chutney..."
                className="w-full h-10 rounded-2xl bg-[#162A17] border border-[#90A955]/20 px-3.5 text-xs text-white placeholder:text-[#5F7358] focus:outline-none focus:border-[#90A955]"
              />
            </div>

            <PaymentModePicker
              value={paymentMode}
              onChange={setPaymentMode}
              totalAmount={totalPrice}
            />

            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={isClosed || submitting}
                onClick={handleAddToCart}
                className="h-14 px-4 sm:px-5 rounded-full bg-[#162A17] border border-[#90A955]/35 text-[#E9F4A3] font-bold text-sm hover:bg-[#233F21] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>

              <button
                type="button"
                disabled={isClosed || submitting}
                onClick={handleOrder}
                className={`flex-1 h-14 rounded-full font-bold text-sm sm:text-base transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  isClosed
                    ? "bg-[#192F1A] text-[#7D9175] cursor-not-allowed"
                    : "bg-white text-[#132613] hover:bg-[#E9F4A3] shadow-xl shadow-black/40 active:scale-[0.99] disabled:opacity-60"
                }`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Confirming...</span>
                  </>
                ) : isClosed ? (
                  "Closed"
                ) : (
                  `Pre-Order • ₹${totalPrice}`
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
