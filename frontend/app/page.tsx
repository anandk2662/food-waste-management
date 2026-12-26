"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Leaf,
  MapPin,
  Plus,
  QrCode,
  Recycle,
  ShoppingBag,
  Sparkles,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import { DishArtwork } from "@/components/dish-artwork";
import { AuroraBackdrop, FadeInView } from "@/components/motion-primitives";
import type { DishArtworkId } from "@/lib/student-store";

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
    sub: "Live rack & shelf assignment",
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

const FEATURED_PLATES: {
  name: string;
  price: string;
  rating: string;
  tag: string;
  portions: string;
  artwork: DishArtworkId;
  cardBg: string;
}[] = [
  {
    name: "Garden Grain Thali",
    price: "₹75",
    rating: "4.9",
    tag: "Campus Favorite",
    portions: "Half • Regular • Large",
    artwork: "thali",
    cardBg: "bg-[#C9D89D]",
  },
  {
    name: "Herb Paneer Wrap",
    price: "₹65",
    rating: "4.8",
    tag: "High Protein",
    portions: "Regular • Large",
    artwork: "paneer-wrap",
    cardBg: "bg-[#E7C8BA]",
  },
  {
    name: "Crisp Millet Dosa",
    price: "₹55",
    rating: "4.7",
    tag: "Morning Special",
    portions: "Half • Regular",
    artwork: "dosa",
    cardBg: "bg-[#EADFC8]",
  },
  {
    name: "Iced Matcha Latte",
    price: "₹55",
    rating: "4.8",
    tag: "Plant-Based",
    portions: "Regular • Large",
    artwork: "matcha-latte",
    cardBg: "bg-[#CFE1CE]",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    icon: Clock,
    title: "Pre-Order Before Cutoff",
    desc: "Pick breakfast, lunch, snacks, or dinner, customize portion size (Half, Regular, or Large), add dietary notes, and lock a 15-minute pickup window.",
  },
  {
    step: "02",
    icon: QrCode,
    title: "QR Token & Rack Pickup",
    desc: "Receive an encrypted token code and QR pass immediately. Track prep progress live and grab your warm meal from the assigned pickup rack.",
  },
  {
    step: "03",
    icon: Recycle,
    title: "Cook Right & Cut Waste",
    desc: "Confirmed pre-orders tell kitchen staff exactly how many portions to cook. Remaining trays are redistributed cleanly and portion feedback refines tomorrow's batch.",
  },
];

const SYSTEM_PILLARS = [
  {
    icon: UtensilsCrossed,
    title: "Right-Sized Portions",
    desc: "Half, Regular, and Large servings prevent forced over-serving on your tray.",
  },
  {
    icon: MapPin,
    title: "Guided Rack Shelves",
    desc: "Know the exact counter and shelf box where your packed meal is waiting.",
  },
  {
    icon: BarChart3,
    title: "Live Kitchen Demand Sync",
    desc: "Pre-orders and walk-in counter orders share unified kitchen batch counts.",
  },
  {
    icon: CheckCircle2,
    title: "One-Tap Attendance & Feedback",
    desc: "Scan on pickup to log attendance and rate portion fit in seconds.",
  },
];

export default function LandingPage() {
  const [slideIdx, setSlideIdx] = useState(0);
  const slide = SLIDES[slideIdx];

  return (
    <AuroraBackdrop className="min-h-screen bg-[#0D1B0E] text-[#F4F7EF] overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#90A955]/15 bg-[#0D1B0E]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-9 h-9 rounded-full bg-[#E9F4A3] text-[#132613] flex items-center justify-center shadow-md">
              <Leaf className="w-4 h-4 fill-[#90A955] text-[#132613]" />
            </span>
            <div className="leading-none">
              <span className="font-display text-xl font-bold tracking-tight text-white block">
                VERDANT
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#90A955]">
                Campus Dining
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-[#B5C6AC]">
            <a href="#menu" className="hover:text-[#E9F4A3] transition-colors">
              Signature Menu
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#E9F4A3] transition-colors"
            >
              How It Works
            </a>
            <a
              href="#impact"
              className="hover:text-[#E9F4A3] transition-colors"
            >
              Zero-Waste Impact
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/login"
              className="h-10 px-4 rounded-full bg-[#162A17] border border-[#90A955]/25 text-xs font-bold text-[#E9F4A3] hover:bg-[#233F21] inline-flex items-center transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="h-10 px-4 sm:px-5 rounded-full bg-white text-[#132613] text-xs font-bold hover:bg-[#E9F4A3] inline-flex items-center gap-1.5 transition-colors shadow-md"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Showcase Card First on Mobile for Visual Punch, Right on Desktop */}
            <div className="lg:col-span-6 lg:order-2">
              <div className="relative bg-gradient-to-b from-[#E9F4A3] via-[#D8E983] to-[#B7CE63] text-[#132613] px-6 pt-7 pb-7 rounded-[2.5rem] overflow-hidden shadow-2xl border border-[#E9F4A3]/40">
                <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-[#90A955]/25 blur-2xl pointer-events-none" />
                <div className="absolute -left-16 bottom-10 w-56 h-56 rounded-full bg-[#4C762D]/15 blur-xl pointer-events-none" />

                {/* Top Pill + Switcher */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#132613] text-[#E9F4A3] px-3.5 py-1.5 text-xs font-semibold shadow-md">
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

                {/* Display Title + Dish Illustration with Smooth Spring Transition */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={slideIdx}
                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.97 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="relative z-10 text-center my-5">
                      <p className="font-display text-4xl sm:text-5xl font-semibold text-[#233F21]/85 leading-none tracking-tight">
                        {slide.line1}
                      </p>
                      <h2 className="font-display text-6xl sm:text-7xl font-bold text-[#132613] leading-[0.9] tracking-tight mt-1">
                        {slide.line2}
                      </h2>
                    </div>

                    <div className="relative z-10 flex items-center justify-center my-3">
                      <div className="drop-shadow-[0_24px_30px_rgba(19,38,19,0.28)]">
                        <DishArtwork
                          artwork={slide.artwork}
                          className="w-48 h-48 sm:w-56 sm:h-56"
                        />
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Slide Indicators */}
                <div className="relative z-10 flex items-center justify-center gap-2 mb-4">
                  {SLIDES.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        slideIdx === idx
                          ? "w-7 bg-[#132613]"
                          : "w-2 bg-[#132613]/25 hover:bg-[#132613]/50"
                      }`}
                    />
                  ))}
                </div>

                {/* Floating Quick Meal Pill */}
                <div className="relative z-10 flex items-center justify-between gap-3 rounded-full bg-[#233F21]/90 backdrop-blur-md text-white pl-5 pr-2 py-2 shadow-xl max-w-xs mx-auto w-full">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#E9F4A3] truncate">
                      {slide.dishName}
                    </p>
                    <p className="text-[11px] text-[#C9D89D] truncate">
                      {slide.sub}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-display font-bold text-base text-white">
                      {slide.price}
                    </span>
                    <Link
                      href="/menu"
                      className="w-9 h-9 rounded-full bg-[#132613] text-[#E9F4A3] flex items-center justify-center hover:bg-[#90A955] hover:text-[#0D1B0E] transition-colors"
                      aria-label="Explore campus menu"
                    >
                      <Plus className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Copy & CTAs */}
            <FadeInView className="lg:col-span-6 lg:order-1 space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#162A17] border border-[#90A955]/30 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#90A955]">
                <Leaf className="w-3.5 h-3.5" />
                Demand-Aware Campus Canteen
              </span>

              <h1 className="font-display text-5xl sm:text-6xl font-bold text-white leading-[0.96] tracking-tight">
                PRE-ORDER SMART.{" "}
                <span className="text-[#E9F4A3]">ZERO PLATE WASTE.</span>
              </h1>

              <p className="text-sm sm:text-base text-[#9CB092] leading-relaxed max-w-xl">
                Reserve your campus breakfast, lunch, snacks, or dinner before
                the kitchen cutoff, choose Half, Regular, or Large portions, and
                grab your hot tray with an instant QR rack token.
              </p>

              {/* Highlight Chips */}
              <div className="flex flex-wrap gap-2.5">
                <span className="rounded-full bg-[#162A17] border border-[#90A955]/20 px-3.5 py-1.5 text-xs font-semibold text-[#C9D89D]">
                  ✓ Pre-Paid Anti-Prank Tokens
                </span>
                <span className="rounded-full bg-[#162A17] border border-[#90A955]/20 px-3.5 py-1.5 text-xs font-semibold text-[#C9D89D]">
                  ✓ 15-Min Pickup Windows
                </span>
                <span className="rounded-full bg-[#162A17] border border-[#90A955]/20 px-3.5 py-1.5 text-xs font-semibold text-[#C9D89D]">
                  ✓ Encrypted QR &amp; Rack Alerts
                </span>
              </div>

              {/* Primary CTAs */}
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link
                  href="/register"
                  className="h-13 px-7 rounded-full bg-white text-[#132613] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#E9F4A3] transition-colors shadow-xl"
                >
                  <span>Create Student / Faculty Account</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className="h-13 px-6 rounded-full bg-[#162A17] border border-[#90A955]/30 text-white font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#233F21] transition-colors"
                >
                  <span>Open Student App</span>
                </Link>
              </div>

              <p className="text-xs text-[#9CB092]">
                Already registered with your institutional ID?{" "}
                <Link
                  href="/login"
                  className="text-[#E9F4A3] font-bold underline decoration-[#90A955] underline-offset-4 hover:text-white"
                >
                  Sign in here
                </Link>
              </p>
            </FadeInView>
          </div>
        </section>

        {/* Signature Menu Highlights */}
        <section
          id="menu"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-[#90A955]/15"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#90A955]">
                Fresh Daily Kitchen Drops
              </span>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mt-1">
                Recommended For Campus
              </h2>
            </div>
            <Link
              href="/menu"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E9F4A3] hover:text-white transition-colors"
            >
              <span>Browse full live menu</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {FEATURED_PLATES.map((item) => (
              <div
                key={item.name}
                className={`rounded-[2rem] ${item.cardBg} text-[#132613] p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-lg hover:-translate-y-1 transition-transform`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold leading-tight">
                      {item.name}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2.5 py-0.5 text-[11px] font-bold mt-1.5">
                      <Star className="w-3 h-3 fill-[#132613]" />
                      {item.rating} • {item.tag}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-center py-2">
                  <DishArtwork
                    artwork={item.artwork}
                    className="w-28 h-28 sm:w-32 sm:h-32 drop-shadow-[0_12px_18px_rgba(19,38,19,0.2)]"
                  />
                </div>

                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#233F21]/80">
                    {item.portions}
                  </p>
                  <div className="flex items-center justify-between rounded-full bg-white/80 pl-3.5 pr-1.5 py-1.5">
                    <span className="font-display text-lg font-bold">
                      {item.price}
                    </span>
                    <Link
                      href="/menu"
                      aria-label={`Pre-order ${item.name}`}
                      className="w-8 h-8 rounded-full bg-[#132613] text-[#E9F4A3] flex items-center justify-center hover:bg-[#4C762D] hover:text-white transition-colors"
                    >
                      <ShoppingBag className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-[#90A955]/15"
        >
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#90A955]">
              Seamless 3-Step Flow
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white mt-1">
              From App Tap To Warm Rack Pickup
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-11 h-11 rounded-full bg-[#233F21] text-[#E9F4A3] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-display text-3xl font-bold text-[#90A955]/45">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#9CB092] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Impact & Core Capabilities */}
        <section
          id="impact"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-[#90A955]/15"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 rounded-[2.25rem] bg-[#233F21] border border-[#90A955]/25 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F4A3] text-[#132613] px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                  <Recycle className="w-3.5 h-3.5" />
                  Demand-Aware Impact
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
                  Cook Only What Campus Truly Eats
                </h2>
                <p className="text-xs sm:text-sm text-[#C9D89D] leading-relaxed">
                  Traditional canteens overcook blindly and toss trays at closing.
                  Verdant connects student bookings directly to batch prep logs,
                  surplus redistribution, and waste-cause analytics.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#132613] p-4">
                  <p className="font-display text-3xl font-bold text-[#E9F4A3]">
                    4 Slots
                  </p>
                  <p className="text-[11px] text-[#9CB092] mt-0.5">
                    Daily meal periods tracked end-to-end
                  </p>
                </div>
                <div className="rounded-2xl bg-[#132613] p-4">
                  <p className="font-display text-3xl font-bold text-[#90A955]">
                    3 Sizes
                  </p>
                  <p className="text-[11px] text-[#9CB092] mt-0.5">
                    Half, Regular &amp; Large portion options
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SYSTEM_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-[2rem] bg-[#162A17] border border-[#90A955]/20 p-5 sm:p-6 flex flex-col justify-between gap-4"
                  >
                    <span className="w-10 h-10 rounded-full bg-[#0D1B0E] border border-[#90A955]/25 text-[#90A955] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="font-display text-2xl font-bold text-white">
                        {pillar.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#9CB092] mt-1.5 leading-relaxed">
                        {pillar.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
          <div className="rounded-[2.5rem] bg-gradient-to-r from-[#E9F4A3] via-[#D8E983] to-[#C9D89D] text-[#132613] p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xl">
            <div className="space-y-2 max-w-xl">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#233F21]">
                Ready For Today&apos;s Meal Window?
              </span>
              <h2 className="font-display text-3xl sm:text-5xl font-bold leading-none">
                Skip the queue and reserve your tray now.
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link
                href="/register"
                className="h-12 px-6 rounded-full bg-[#132613] text-[#E9F4A3] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#233F21] transition-colors"
              >
                <span>Register Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="h-12 px-6 rounded-full bg-white/85 text-[#132613] font-bold text-sm inline-flex items-center justify-center hover:bg-white transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#90A955]/15 bg-[#0A150B]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9CB092]">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#233F21] text-[#E9F4A3] flex items-center justify-center">
              <Leaf className="w-3.5 h-3.5" />
            </span>
            <span>
              <strong className="text-white font-display tracking-wide">
                VERDANT
              </strong>{" "}
              — Demand-Aware Food Service &amp; Waste Management System
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/menu" className="hover:text-[#E9F4A3]">
              Menu
            </Link>
            <Link href="/bookings" className="hover:text-[#E9F4A3]">
              Bookings
            </Link>
            <Link href="/pickup" className="hover:text-[#E9F4A3]">
              QR Pickup
            </Link>
            <Link href="/login" className="hover:text-[#E9F4A3]">
              Student Sign In
            </Link>
          </div>
        </div>
      </footer>
    </AuroraBackdrop>
  );
}
