"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Leaf, Plus, Sparkles } from "lucide-react";
import { DishArtwork } from "@/components/dish-artwork";

const SLIDES = [
  {
    badge: "Your daily campus pour & plate",
    line1: "your Meal",
    line2: "your way",
    dishName: "Garden Grain Thali",
    price: "₹75",
    artwork: "thali" as const,
    sub: "Pre-order ahead • Skip the queue",
  },
  {
    badge: "Instant QR pickup token",
    line1: "skip Lines",
    line2: "grab & go",
    dishName: "Herb Paneer Wrap",
    price: "₹65",
    artwork: "paneer-wrap" as const,
    sub: "Live kitchen status from prep to ready",
  },
  {
    badge: "Demand-aware campus dining",
    line1: "zero Waste",
    line2: "fresh Prep",
    dishName: "Iced Matcha Latte",
    price: "₹55",
    artwork: "matcha-latte" as const,
    sub: "Your booking helps kitchens cook right",
  },
];

export default function WelcomePage() {
  const [slideIdx, setSlideIdx] = useState(0);
  const slide = SLIDES[slideIdx];

  return (
    <div className="min-h-screen bg-[#0D1B0E] flex items-center justify-center md:p-8">
      <div className="w-full min-h-screen md:min-h-0 md:max-w-5xl md:grid md:grid-cols-12 md:rounded-[2.5rem] md:overflow-hidden md:border md:border-[#90A955]/25 md:shadow-2xl bg-[#0D1B0E]">
        {/* Vibrant Botanical Hero Panel (Left Phone Screen in Design Image 1) */}
        <div className="md:col-span-7 relative bg-gradient-to-b from-[#E9F4A3] via-[#D8E983] to-[#B7CE63] text-[#132613] px-6 pt-8 pb-8 flex flex-col justify-between min-h-[66vh] md:min-h-[620px] rounded-b-[2.5rem] md:rounded-b-none md:rounded-r-[2.5rem] overflow-hidden">
          {/* Decorative soft leaf rings */}
          <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-[#90A955]/25 blur-2xl pointer-events-none" />
          <div className="absolute -left-16 bottom-12 w-56 h-56 rounded-full bg-[#4C762D]/15 blur-xl pointer-events-none" />

          {/* Top Pill Badge */}
          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#132613] text-[#E9F4A3] px-4 py-1.5 text-xs font-semibold shadow-md">
              <Leaf className="w-3.5 h-3.5 text-[#90A955]" />
              {slide.badge}
            </span>
            <button
              type="button"
              onClick={() => setSlideIdx((s) => (s + 1) % SLIDES.length)}
              className="w-9 h-9 rounded-full bg-[#132613]/10 hover:bg-[#132613]/20 flex items-center justify-center text-[#132613] transition-colors cursor-pointer"
              aria-label="Next feature highlight"
            >
              <Sparkles className="w-4 h-4" />
            </button>
          </div>

          {/* Display Title */}
          <div className="relative z-10 text-center my-4">
            <p className="font-display text-4xl sm:text-5xl font-semibold text-[#233F21]/85 leading-none tracking-tight">
              {slide.line1}
            </p>
            <h1 className="font-display text-6xl sm:text-7xl font-bold text-[#132613] leading-[0.9] tracking-tight mt-1">
              {slide.line2}
            </h1>
          </div>

          {/* Center Dish Illustration */}
          <div className="relative z-10 flex items-center justify-center my-2">
            <div className="drop-shadow-[0_24px_30px_rgba(19,38,19,0.28)] transition-all duration-300">
              <DishArtwork
                artwork={slide.artwork}
                className="w-52 h-52 sm:w-60 sm:h-60"
              />
            </div>
          </div>

          {/* Floating Quick Meal Pill Card (bottom-left of hero like Image 1) */}
          <div className="relative z-10 flex items-center justify-between gap-3 rounded-full bg-[#233F21]/85 backdrop-blur-md text-white pl-5 pr-2 py-2 shadow-xl max-w-xs mx-auto w-full">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#E9F4A3] truncate">
                {slide.dishName}
              </p>
              <p className="text-[11px] text-[#C9D89D] truncate">{slide.sub}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-display font-bold text-base text-white">
                {slide.price}
              </span>
              <Link
                href="/dashboard"
                className="w-9 h-9 rounded-full bg-[#132613] text-[#E9F4A3] flex items-center justify-center hover:bg-[#90A955] hover:text-[#0D1B0E] transition-colors"
                aria-label="Explore menu"
              >
                <Plus className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Dark Forest Action Panel */}
        <div className="md:col-span-5 px-6 py-8 md:p-10 flex flex-col justify-between gap-8 bg-[#0D1B0E]">
          {/* Desktop Brand Intro */}
          <div className="hidden md:block space-y-3">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#90A955]">
              <Leaf className="w-4 h-4" />
              Verdant Campus Canteen
            </span>
            <h2 className="font-display text-4xl font-bold text-white leading-tight">
              Pre-order smart. Zero plate waste.
            </h2>
            <p className="text-sm text-[#9CB092] leading-relaxed">
              Reserve your breakfast, lunch, snacks, or dinner before cutoff,
              pick up with your QR token in seconds, and share portion feedback.
            </p>
          </div>

          {/* Carousel Indicator + CTAs */}
          <div className="space-y-6 my-auto md:my-0">
            <div className="flex items-center justify-center md:justify-start gap-2">
              {SLIDES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    slideIdx === idx
                      ? "w-7 bg-[#E9F4A3]"
                      : "w-2 bg-[#233F21] hover:bg-[#4C762D]"
                  }`}
                />
              ))}
            </div>

            <div className="space-y-3">
              <Link
                href="/dashboard"
                className="w-full h-14 rounded-full bg-white text-[#132613] font-bold text-base flex items-center justify-center gap-2 hover:bg-[#E9F4A3] transition-colors shadow-lg"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <p className="text-center md:text-left text-xs text-[#9CB092]">
                Have an institutional account?{" "}
                <Link
                  href="/login"
                  className="text-white font-bold underline decoration-[#90A955] underline-offset-4 hover:text-[#E9F4A3]"
                >
                  Sign in
                </Link>{" "}
                or{" "}
                <Link
                  href="/register"
                  className="text-[#E9F4A3] font-bold underline decoration-[#90A955] underline-offset-4 hover:text-white"
                >
                  Register
                </Link>
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center justify-between pt-4 border-t border-[#90A955]/15 text-xs text-[#9CB092]">
            <span>Student & Faculty Portal</span>
            <span className="text-[#90A955] font-semibold">
              Pre-order Cutoff: 11:15 AM
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
