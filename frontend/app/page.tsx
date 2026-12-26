"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Clock,
  Flame,
  QrCode,
  Recycle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Timer,
  UtensilsCrossed,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { DishArtwork } from "@/components/dish-artwork";
import {
  AuroraBackdrop,
  FadeInView,
  SpotlightSurface,
} from "@/components/motion-primitives";
import { ThemeToggle } from "@/components/theme-toggle";

const SLIDES = [
  {
    tag: "Breakfast • 07:30 – 09:30",
    name: "Masala Dosa & Sambar",
    subtitle: "Crisp fermented crepe • Pre-book discount ₹45 vs ₹55 walk-in",
    badge: "4.9★ Popular",
    artwork: "dosa" as const,
    savedKg: "2.4 kg zero-waste today",
  },
  {
    tag: "Lunch • 12:00 – 14:30",
    name: "Campus Executive Thali",
    subtitle: "Half / Regular / Large portions • Custom sized to stop plate waste",
    badge: "94% Demand Match",
    artwork: "thali" as const,
    savedKg: "4.1 kg surplus prevented",
  },
  {
    tag: "Evening • 16:30 – 18:15",
    name: "Spiced Paneer Wrap & Chai",
    subtitle: "Freshly rolled per confirmed token • Instant rack pickup",
    badge: "Zero Queue QR",
    artwork: "paneer-wrap" as const,
    savedKg: "98% on-time collection",
  },
];

const FEATURED_PLATES = [
  {
    name: "Spiced Paneer Wrap",
    rating: "4.8",
    price: "₹85",
    tag: "Lunch Favorite",
    artwork: "paneer-wrap" as const,
    portions: "Half • Regular • Large",
  },
  {
    name: "Masala Dosa Combo",
    rating: "4.9",
    price: "₹45",
    tag: "Pre-Order Save ₹10",
    artwork: "dosa" as const,
    portions: "Regular • Large",
  },
  {
    name: "Moong Dal Khichdi Bowl",
    rating: "4.7",
    price: "₹60",
    tag: "High Demand",
    artwork: "khichdi" as const,
    portions: "Half • Regular",
  },
  {
    name: "Executive Thali",
    rating: "4.9",
    price: "₹75",
    tag: "Cooked To Count",
    artwork: "thali" as const,
    portions: "Half • Regular • Large",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Pre-Order Before Cutoff",
    desc: "Pick Half, Regular, or Large portions and reserve your slot online before the kitchen locks batch quantities.",
    icon: Timer,
  },
  {
    step: "02",
    title: "Kitchen Cooks Exact Count",
    desc: "Chefs see verified pre-order demand on the Ops board instead of guessing blind batches that end up wasted.",
    icon: UtensilsCrossed,
  },
  {
    step: "03",
    title: "Scan QR & Skip The Line",
    desc: "Walk straight to your assigned warm rack, flash your Saffron QR pass, and pick up your meal in seconds.",
    icon: QrCode,
  },
];

const SYSTEM_PILLARS = [
  {
    title: "Demand-Aware Cooking",
    desc: "Confirmed pre-orders set exact batch targets across Breakfast, Lunch, Snacks, and Dinner windows.",
    icon: BarChart3,
  },
  {
    title: "Portion-Right Choices",
    desc: "Students pick Half, Regular, or Large sizes upfront so edible leftovers never go to the bin.",
    icon: Recycle,
  },
  {
    title: "Dual Campus Portals",
    desc: "Fast mobile ordering for students and faculty, synchronized in real time with the kitchen & counter console.",
    icon: ShieldCheck,
  },
  {
    title: "Surplus Flash Drops",
    desc: "Unclaimed trays turn into discounted flash deals near closing time instead of ending up as food waste.",
    icon: Sparkles,
  },
];

export default function LandingPage() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 4800);
    return () => clearInterval(timer);
  }, []);

  const current = SLIDES[activeSlide];

  return (
    <AuroraBackdrop className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-line bg-shell">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
          <Link href="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-cta text-cta-ink flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg sm:text-2xl font-bold tracking-wide text-ink leading-none">
                SAFFRON
              </p>
              <p className="hidden sm:block text-[10px] uppercase tracking-[0.18em] text-accent font-semibold">
                Demand-Aware Campus Dining
              </p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-muted-ink">
            <a href="#menu" className="hover:text-ink transition-colors">
              Live Menu
            </a>
            <a
              href="#how-it-works"
              className="hover:text-ink transition-colors"
            >
              How It Works
            </a>
            <a href="#impact" className="hover:text-ink transition-colors">
              Zero-Waste Tech
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeToggle className="h-8 sm:h-10 px-2.5 sm:px-3" />
            <Link
              href="/login"
              className="h-8 sm:h-10 px-3 sm:px-4 rounded-full bg-elevated border border-line text-[11px] sm:text-xs font-bold text-ink inline-flex items-center hover:bg-hover transition-colors whitespace-nowrap"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="h-8 sm:h-10 px-3 sm:px-4 rounded-full bg-cta text-cta-ink text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 hover:opacity-90 transition-colors whitespace-nowrap"
            >
              <span className="hidden sm:inline">Get </span>
              <span>Start</span>
              <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 relative z-10">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-12 sm:pt-14 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <FadeInView className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-card border border-line px-3.5 py-1.5 text-xs font-semibold text-ink">
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                Pre-order smarter • Cook to demand • Zero food waste
              </div>

              <h1 className="font-display text-4xl sm:text-6xl font-bold leading-[0.98] tracking-tight text-ink">
                Reserve Fresh Campus Meals{" "}
                <span className="text-accent">Before Cutoff.</span>
              </h1>

              <p className="text-sm sm:text-base text-muted-ink max-w-xl leading-relaxed">
                Skip long canteen queues, save with pre-booking discounts, choose
                your exact portion size, and collect hot meals with a single QR
                pass—while helping the campus kitchen eliminate daily overcooking.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link
                  href="/login"
                  className="h-12 px-6 rounded-full bg-cta text-cta-ink font-bold text-sm inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Order Today&apos;s Meal</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/register"
                  className="h-12 px-6 rounded-full bg-card border border-line text-ink font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-hover transition-colors"
                >
                  <span>Create Campus Account</span>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-2.5 pt-2">
                <SpotlightSurface className="rounded-2xl bg-card border border-line p-2.5 sm:p-3.5">
                  <p className="font-display text-xl sm:text-3xl font-bold text-accent">
                    -38%
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-muted-ink mt-0.5 leading-tight">
                    Surplus cooked waste
                  </p>
                </SpotlightSurface>
                <SpotlightSurface className="rounded-2xl bg-card border border-line p-2.5 sm:p-3.5">
                  <p className="font-display text-xl sm:text-3xl font-bold text-accent">
                    &lt; 25s
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-muted-ink mt-0.5 leading-tight">
                    QR rack pickup time
                  </p>
                </SpotlightSurface>
                <SpotlightSurface className="rounded-2xl bg-card border border-line p-2.5 sm:p-3.5">
                  <p className="font-display text-xl sm:text-3xl font-bold text-ink">
                    100%
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-muted-ink mt-0.5 leading-tight">
                    Verified pre-paid tokens
                  </p>
                </SpotlightSurface>
              </div>
            </FadeInView>

            <FadeInView delay={0.1} className="lg:col-span-6">
              <div className="rounded-[2.25rem] bg-card border border-line p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between text-xs text-muted-ink px-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <Clock className="w-3.5 h-3.5 text-accent" />
                    Live Service Preview
                  </span>
                  <div className="flex items-center gap-1.5">
                    {SLIDES.map((s, idx) => (
                      <button
                        key={s.name}
                        type="button"
                        aria-label={`Show ${s.name}`}
                        onClick={() => setActiveSlide(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          activeSlide === idx
                            ? "w-6 bg-accent"
                            : "w-2 bg-elevated hover:bg-[#F59E0B]/60"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="relative min-h-[268px] sm:min-h-[276px]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={current.name}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="rounded-[1.75rem] bg-elevated border border-line p-5 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-5"
                    >
                      <div className="space-y-3 flex-1">
                        <span className="inline-block rounded-full bg-card border border-line px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
                          {current.tag}
                        </span>
                        <h2 className="font-display text-3xl sm:text-4xl font-bold leading-none text-ink">
                          {current.name}
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-ink">
                          {current.subtitle}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="rounded-full bg-cta text-cta-ink px-3 py-1 text-[11px] font-bold">
                            {current.badge}
                          </span>
                          <span className="rounded-full bg-card border border-line text-ink px-3 py-1 text-[11px] font-bold">
                            {current.savedKg}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        <DishArtwork
                          artwork={current.artwork}
                          className="w-36 h-36 sm:w-40 sm:h-40"
                        />
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="rounded-2xl bg-elevated border border-line p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-card border border-line flex items-center justify-center text-accent">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-ink">
                        Instant Token: FRW-1204 • Counter A / Rack R2
                      </p>
                      <p className="text-[11px] text-muted-ink">
                        Verified online payment • Fast pickup active
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/dashboard"
                    className="shrink-0 h-9 px-3.5 rounded-full bg-cta text-cta-ink text-xs font-bold inline-flex items-center gap-1 hover:opacity-90 transition-colors"
                  >
                    Open App
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </FadeInView>
          </div>
        </section>

        {/* Signature Menu Highlights */}
        <section
          id="menu"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-line"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
                Fresh Daily Kitchen Drops
              </span>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-ink mt-1">
                Recommended For Campus
              </h2>
            </div>
            <Link
              href="/menu"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:text-ink transition-colors"
            >
              <span>Browse full live menu</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {FEATURED_PLATES.map((item) => (
              <div
                key={item.name}
                className="rounded-[2rem] bg-card border border-line text-ink p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-line-strong transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold leading-tight text-ink">
                      {item.name}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-elevated border border-line px-2.5 py-0.5 text-[11px] font-bold mt-1.5 text-ink">
                      <Star className="w-3 h-3 fill-accent text-accent" />
                      {item.rating} • {item.tag}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-center py-3 rounded-2xl bg-elevated border border-line">
                  <DishArtwork
                    artwork={item.artwork}
                    className="w-24 h-24 sm:w-28 sm:h-28"
                  />
                </div>

                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-ink">
                    {item.portions}
                  </p>
                  <div className="flex items-center justify-between rounded-full bg-elevated border border-line pl-3.5 pr-1.5 py-1.5">
                    <span className="font-display text-lg font-bold text-accent">
                      {item.price}
                    </span>
                    <Link
                      href="/menu"
                      aria-label={`Pre-order ${item.name}`}
                      className="w-8 h-8 rounded-full bg-cta text-cta-ink flex items-center justify-center hover:bg-cta hover:text-cta-ink transition-colors"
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
          className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-line"
        >
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              Seamless 3-Step Flow
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-ink mt-1">
              From App Tap To Warm Rack Pickup
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <SpotlightSurface
                  key={item.step}
                  className="rounded-[2rem] bg-card border border-line p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-11 h-11 rounded-full bg-elevated border border-line text-accent flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-display text-3xl font-bold text-accent/40">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-ink">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-ink leading-relaxed">
                    {item.desc}
                  </p>
                </SpotlightSurface>
              );
            })}
          </div>
        </section>

        {/* Impact & Core Capabilities */}
        <section
          id="impact"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-line"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 rounded-[2.25rem] bg-card border border-line p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cta text-cta-ink px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                  <Recycle className="w-3.5 h-3.5" />
                  Demand-Aware Impact
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink leading-tight">
                  Cook Only What Campus Truly Eats
                </h2>
                <p className="text-xs sm:text-sm text-muted-ink leading-relaxed">
                  Traditional canteens overcook blindly and toss trays at closing.
                  Saffron connects student bookings directly to batch prep logs,
                  surplus redistribution, and waste-cause analytics.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-elevated border border-line p-4">
                  <p className="font-display text-3xl font-bold text-accent">
                    4 Slots
                  </p>
                  <p className="text-[11px] text-muted-ink mt-0.5">
                    Daily meal periods tracked end-to-end
                  </p>
                </div>
                <div className="rounded-2xl bg-elevated border border-line p-4">
                  <p className="font-display text-3xl font-bold text-accent">
                    3 Sizes
                  </p>
                  <p className="text-[11px] text-muted-ink mt-0.5">
                    Half, Regular &amp; Large portion options
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SYSTEM_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <SpotlightSurface
                    key={pillar.title}
                    className="rounded-[2rem] bg-card border border-line p-5 sm:p-6 flex flex-col justify-between gap-4"
                  >
                    <span className="w-10 h-10 rounded-full bg-elevated border border-line text-accent flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="font-display text-2xl font-bold text-ink">
                        {pillar.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-ink mt-1.5 leading-relaxed">
                        {pillar.desc}
                      </p>
                    </div>
                  </SpotlightSurface>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
          <div className="rounded-[2.5rem] bg-card border border-line-strong text-ink p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
                Ready For Today&apos;s Meal Window?
              </span>
              <h2 className="font-display text-3xl sm:text-5xl font-bold leading-none text-ink">
                Skip the queue and reserve your tray now.
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link
                href="/register"
                className="h-12 px-6 rounded-full bg-cta text-cta-ink font-bold text-sm inline-flex items-center justify-center gap-2 hover:opacity-90 transition-colors"
              >
                <span>Register Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="h-12 px-6 rounded-full bg-elevated border border-line text-ink font-bold text-sm inline-flex items-center justify-center hover:bg-hover transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-shell">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted-ink">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-cta text-cta-ink flex items-center justify-center">
              <Flame className="w-3.5 h-3.5" />
            </span>
            <span>
              <strong className="text-ink font-display tracking-wide">
                SAFFRON
              </strong>{" "}
              — Demand-Aware Food Service &amp; Waste Management
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-ink">
              Student / Faculty Login
            </Link>
            <Link href="/register" className="hover:text-ink">
              Register
            </Link>
            <Link href="/menu" className="hover:text-ink">
              Today&apos;s Menu
            </Link>
          </div>
        </div>
      </footer>
    </AuroraBackdrop>
  );
}
