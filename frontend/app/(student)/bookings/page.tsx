"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Ban,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquareHeart,
  QrCode,
  RotateCcw,
  Star,
  X,
} from "lucide-react";
import { StudentShell } from "@/components/student-shell";
import { DishArtwork } from "@/components/dish-artwork";
import { type Booking, useStudentStore } from "@/lib/student-store";
import { ApiError } from "@/lib/api/client";
import { useToast } from "@/components/toast-provider";

export default function BookingsPage() {
  const {
    bookings,
    menuItems,
    setSelectedItem,
    cancelBooking,
    submitFeedback,
    feedbackList,
  } = useStudentStore();
  const toast = useToast();
  const [tab, setTab] = useState<"active" | "history">("active");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // Inline feedback modal for collected past orders
  const [feedbackBooking, setFeedbackBooking] = useState<Booking | null>(null);
  const [fbRating, setFbRating] = useState(5);
  const [fbPortionFit, setFbPortionFit] = useState<
    "Just Right" | "Too Large" | "Too Small"
  >("Just Right");
  const [fbComment, setFbComment] = useState("");
  const [submittingFb, setSubmittingFb] = useState(false);

  const activeBookings = bookings.filter(
    (b) => b.status === "ordered" || b.status === "preparing" || b.status === "ready"
  );
  const pastBookings = bookings.filter(
    (b) => b.status === "collected" || b.status === "cancelled"
  );
  const filtered = tab === "active" ? activeBookings : pastBookings;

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

  const handleReorder = (b: Booking) => {
    const match =
      menuItems.find((item) => item.id === b.itemId) ??
      menuItems.find((item) => item.name.toLowerCase() === b.itemName.toLowerCase());
    if (!match) {
      toast.info(
        `${b.itemName} is not currently in an open menu window.`,
        "Unavailable Today"
      );
      return;
    }
    setSelectedItem(match);
  };

  const handleOpenFeedback = (b: Booking) => {
    setFeedbackBooking(b);
    setFbRating(5);
    setFbPortionFit("Just Right");
    setFbComment("");
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackBooking) return;
    setSubmittingFb(true);
    try {
      await submitFeedback({
        bookingId: feedbackBooking.id,
        rating: fbRating,
        portionFit: fbPortionFit,
        comment: fbComment.trim() || "Fresh, warm, and well-portioned!",
      });
      toast.success(
        "Thank you! Your meal & portion feedback helps cut food waste.",
        "Feedback Submitted"
      );
      setFeedbackBooking(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not submit feedback.",
        "Submission Failed"
      );
    } finally {
      setSubmittingFb(false);
    }
  };

  return (
    <StudentShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F97316]">
              <CalendarCheck2 className="w-3.5 h-3.5" />
              Pre-Orders &amp; Past Order History
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF6F0] mt-0.5">
              My Meal Bookings
            </h2>
          </div>

          <div className="inline-flex rounded-full bg-[#1C1814] border border-[#FAF6F0]/10 p-1 self-start">
            <button
              type="button"
              onClick={() => setTab("active")}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                tab === "active"
                  ? "bg-[#F97316] text-[#0F0D0B]"
                  : "text-[#B8AFA6] hover:text-[#FAF6F0]"
              }`}
            >
              Active ({activeBookings.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("history")}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                tab === "history"
                  ? "bg-[#FAF6F0] text-[#0F0D0B]"
                  : "text-[#B8AFA6] hover:text-[#FAF6F0]"
              }`}
            >
              Past Orders ({pastBookings.length})
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[2rem] bg-[#1C1814] border border-[#FAF6F0]/10 p-8 text-center space-y-3">
            <p className="font-display text-2xl font-bold text-[#FAF6F0]">
              No {tab === "active" ? "active" : "past"} orders yet
            </p>
            <p className="text-sm text-[#B8AFA6]">
              Pre-order from today&apos;s menu to reserve your meal before cutoff.
            </p>
            <Link
              href="/menu"
              className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-[#FAF6F0] text-[#0F0D0B] font-bold text-xs hover:bg-[#FDE68A]"
            >
              Explore Menu
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((b) => {
              const statusPill =
                b.status === "ready"
                  ? "bg-[#FDE68A] text-[#0F0D0B]"
                  : b.status === "collected"
                  ? "bg-[#38BDF8]/15 text-[#7DD3FC]"
                  : b.status === "cancelled"
                  ? "bg-[#F43F5E]/20 text-[#FDA4AF]"
                  : "bg-[#F97316]/20 text-[#FDE68A]";

              const itemPhoto = menuItems.find((m) => m.id === b.itemId)?.imageUrl;
              const existingReview = feedbackList.find((f) => f.bookingId === b.id);

              return (
                <div
                  key={b.id}
                  className="rounded-[1.75rem] bg-[#1C1814] border border-[#FAF6F0]/10 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-lg"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-16 h-16 rounded-2xl bg-[#FAF6F0] flex items-center justify-center shrink-0 overflow-hidden">
                        <DishArtwork
                          artwork={b.artwork}
                          imageUrl={itemPhoto}
                          alt={b.itemName}
                          className="w-14 h-14"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusPill}`}
                          >
                            {b.status}
                          </span>
                          <span className="text-[11px] font-mono text-[#F59E0B]">
                            {b.tokenCode}
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-[#FAF6F0] mt-1 truncate">
                          {b.itemName}
                        </h3>
                        <p className="text-xs text-[#B8AFA6]">
                          {b.portion} • Qty {b.quantity} • ₹{b.totalPrice}
                        </p>
                      </div>
                    </div>

                    {b.status !== "cancelled" && (
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          b.paymentStatus === "paid"
                            ? "bg-[#F97316]/20 text-[#FDE68A]"
                            : "bg-[#F43F5E]/15 text-[#FDA4AF]"
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {b.paymentStatus === "paid"
                          ? "Pre-Paid"
                          : `Walk-in ₹${b.totalPrice}`}
                      </span>
                    )}
                  </div>

                  <div className="rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/10 p-3 text-xs text-[#D6CFC7] flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#F97316]" />
                      {b.dateLabel} • {b.pickupSlotLabel}
                    </span>
                    <span className="font-semibold text-[#FAF6F0]">
                      {b.counter}
                      {b.rackSlot && b.rackSlot !== "Unassigned"
                        ? ` • ${b.rackSlot}`
                        : ""}
                    </span>
                  </div>

                  {existingReview && (
                    <div className="rounded-2xl bg-[#120F0D] border border-[#F59E0B]/20 px-3 py-2 text-[11px] text-[#D6CFC7] flex items-center justify-between gap-2">
                      <span className="truncate">&ldquo;{existingReview.comment}&rdquo;</span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#FDE68A] shrink-0">
                        <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                        {existingReview.rating}/5 ({existingReview.portionFit})
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {(b.status === "ordered" ||
                      b.status === "preparing" ||
                      b.status === "ready") && (
                      <>
                        <Link
                          href="/pickup"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0] text-[#0F0D0B] px-4 py-2 text-xs font-bold hover:bg-[#FDE68A]"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          View QR Pass
                        </Link>
                        {b.canCancel && (
                          <button
                            type="button"
                            disabled={cancellingId === b.id}
                            onClick={() => void handleCancel(b.id)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#F43F5E]/15 text-[#FDA4AF] hover:bg-[#F43F5E]/25 px-4 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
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

                    {(b.status === "collected" || b.status === "cancelled") && (
                      <div className="flex flex-wrap items-center gap-2 w-full justify-between">
                        <div className="flex items-center gap-2">
                          {b.status === "collected" && !b.feedbackSubmitted && (
                            <button
                              type="button"
                              onClick={() => handleOpenFeedback(b)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] text-[#0F0D0B] px-4 py-2 text-xs font-bold hover:bg-[#F59E0B] cursor-pointer"
                            >
                              <MessageSquareHeart className="w-3.5 h-3.5" />
                              Give Feedback
                            </button>
                          )}
                          {b.status === "collected" && b.feedbackSubmitted && (
                            <span className="text-xs font-semibold text-[#F59E0B]">
                              ✓ Feedback submitted
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleReorder(b)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#29221B] text-[#FAF6F0] hover:bg-[#F97316] hover:text-[#0F0D0B] px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Order Again
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Inline Feedback Modal */}
        {feedbackBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <form
              onSubmit={handleFeedbackSubmit}
              className="w-full max-w-md rounded-[2rem] bg-[#1C1814] border border-[#FAF6F0]/15 p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono font-bold text-[#F59E0B]">
                    {feedbackBooking.tokenCode} • {feedbackBooking.portion} Portion
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#FAF6F0] mt-0.5">
                    Rate {feedbackBooking.itemName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedbackBooking(null)}
                  className="w-9 h-9 rounded-full bg-[#120F0D] flex items-center justify-center text-[#FAF6F0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#B8AFA6] mb-2">
                  Meal Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFbRating(star)}
                      className="w-11 h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/10 flex items-center justify-center cursor-pointer hover:border-[#F97316]"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= fbRating
                            ? "fill-[#F59E0B] text-[#F59E0B]"
                            : "text-[#57534E]"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#B8AFA6] mb-2">
                  Portion Size Fit
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["Too Small", "Just Right", "Too Large"] as const).map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      onClick={() => setFbPortionFit(fit)}
                      className={`h-10 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        fbPortionFit === fit
                          ? "bg-[#F97316] text-[#0F0D0B]"
                          : "bg-[#120F0D] text-[#D6CFC7] hover:bg-[#29221B]"
                      }`}
                    >
                      {fit}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#B8AFA6] mb-1.5">
                  Review Comment
                </label>
                <textarea
                  rows={3}
                  value={fbComment}
                  onChange={(e) => setFbComment(e.target.value)}
                  placeholder="Share taste, temperature, or portion feedback..."
                  className="w-full rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 p-3 text-sm text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingFb}
                className="w-full h-12 rounded-full bg-[#FAF6F0] text-[#0F0D0B] font-bold text-sm hover:bg-[#FDE68A] disabled:opacity-60 cursor-pointer"
              >
                {submittingFb ? "Submitting..." : "Submit Meal Feedback"}
              </button>
            </form>
          </div>
        )}
      </div>
    </StudentShell>
  );
}
