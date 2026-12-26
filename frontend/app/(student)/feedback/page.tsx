"use client";

import React, { useState } from "react";
import { CheckCircle2, MessageSquareHeart, Star } from "lucide-react";
import { StudentShell } from "@/components/student-shell";
import { DishArtwork } from "@/components/dish-artwork";
import { useStudentStore } from "@/lib/student-store";
import { useToast } from "@/components/toast-provider";

export default function FeedbackPage() {
  const { bookings, feedbackList, submitFeedback } = useStudentStore();
  const toast = useToast();

  const pendingBookings = bookings.filter(
    (b) => b.status === "collected" && !b.feedbackSubmitted
  );

  const [selectedBookingId, setSelectedBookingId] = useState(
    pendingBookings[0]?.id ?? ""
  );
  const [rating, setRating] = useState(5);
  const [portionFit, setPortionFit] = useState<
    "Just Right" | "Too Large" | "Too Small"
  >("Just Right");
  const [comment, setComment] = useState("");

  const activePending =
    pendingBookings.find((b) => b.id === selectedBookingId) ?? pendingBookings[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePending) return;
    try {
      await submitFeedback({
        bookingId: activePending.id,
        rating,
        portionFit,
        comment: comment.trim() || "Great quality and balanced portion size.",
      });
      setComment("");
      toast.success("Your meal rating helps calibrate campus portions!", "Feedback Saved");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not submit feedback.",
        "Feedback Failed"
      );
    }
  };

  return (
    <StudentShell>
      <div className="space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F97316]">
            <MessageSquareHeart className="w-3.5 h-3.5" />
            Meal Quality &amp; Portion Feedback
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF6F0] mt-0.5">
            Help Tune Kitchen Portions
          </h2>
          <p className="text-xs sm:text-sm text-[#B8AFA6] mt-1">
            Ratings and portion feedback help the canteen reduce plate leftovers.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Submit Feedback Form */}
          <div className="lg:col-span-6 rounded-[2rem] bg-[#1C1814] border border-[#FAF6F0]/10 p-5 sm:p-6 shadow-lg">
            {!activePending ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-[#F97316] mx-auto" />
                <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
                  All collected meals reviewed!
                </h3>
                <p className="text-xs text-[#B8AFA6]">
                  Once you collect your next pre-order, you can rate it here.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {pendingBookings.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto no-scrollbar">
                    {pendingBookings.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelectedBookingId(b.id)}
                        className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                          activePending.id === b.id
                            ? "bg-[#F97316] text-[#0F0D0B]"
                            : "bg-[#120F0D] text-[#B8AFA6]"
                        }`}
                      >
                        {b.itemName}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3.5 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/10 p-3.5">
                  <div className="w-14 h-14 rounded-xl bg-[#FAF6F0] flex items-center justify-center shrink-0">
                    <DishArtwork
                      artwork={activePending.artwork}
                      className="w-12 h-12"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] font-mono text-[#F59E0B]">
                      {activePending.tokenCode} • Collected{" "}
                      {activePending.redeemedAt}
                    </p>
                    <h3 className="font-display text-xl font-bold text-[#FAF6F0]">
                      {activePending.itemName}
                    </h3>
                    <p className="text-xs text-[#B8AFA6]">
                      {activePending.portion} Portion
                    </p>
                  </div>
                </div>

                {/* Star Rating */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#B8AFA6] mb-2">
                    Overall Rating
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="w-11 h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/10 flex items-center justify-center cursor-pointer hover:border-[#F97316]"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= rating
                              ? "fill-[#F59E0B] text-[#F59E0B]"
                              : "text-[#57534E]"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Portion Fit */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#B8AFA6] mb-2">
                    How was the portion size?
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["Too Small", "Just Right", "Too Large"] as const).map(
                      (fit) => (
                        <button
                          key={fit}
                          type="button"
                          onClick={() => setPortionFit(fit)}
                          className={`h-10 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                            portionFit === fit
                              ? "bg-[#F97316] text-[#0F0D0B]"
                              : "bg-[#120F0D] text-[#D6CFC7] hover:bg-[#29221B]"
                          }`}
                        >
                          {fit}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="fb-comment"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#B8AFA6] mb-2"
                  >
                    Optional Review
                  </label>
                  <textarea
                    id="fb-comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Taste, temperature, pickup speed, or leftover feedback..."
                    className="w-full rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 p-3.5 text-sm text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none focus:border-[#F97316]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-full bg-[#FAF6F0] text-[#0F0D0B] font-bold text-sm hover:bg-[#FDE68A] transition-colors cursor-pointer"
                >
                  Submit Feedback
                </button>
              </form>
            )}
          </div>

          {/* Past Feedback History */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
              Your Submitted Reviews
            </h3>
            {feedbackList.map((fb) => (
              <div
                key={fb.id}
                className="rounded-3xl bg-[#1C1814] border border-[#FAF6F0]/10 p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-lg font-bold text-[#FAF6F0]">
                    {fb.itemName}
                  </h4>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#29221B] px-2.5 py-0.5 text-xs font-bold text-[#FDE68A]">
                    <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                    {fb.rating}/5
                  </span>
                </div>
                <p className="text-xs text-[#D6CFC7]">{fb.comment}</p>
                <div className="flex items-center justify-between text-[11px] text-[#F59E0B]">
                  <span>Portion: {fb.portionFit}</span>
                  <span className="text-[#B8AFA6]">{fb.createdAt}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
