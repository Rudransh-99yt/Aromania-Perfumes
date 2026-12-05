"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatINR, getPriceAnchor } from "@/lib/pricing";
import type { HeroCarouselSlide } from "@/lib/resolveMedia";

interface EditorialOpeningHeroProps {
  slides: HeroCarouselSlide[];
}

const SLIDE_INTERVAL_MS = 6500;

const SLIDE_FOCUS_CLASS: Record<HeroCarouselSlide["id"], string> = {
  "after-dark": "object-[50%_15%] md:object-[50%_18%]",
  "vanilla-coffee": "object-center md:object-[62%_38%]",
  "floral-bloom": "object-top md:object-[55%_14%]",
  "white-oud": "object-center md:object-[54%_34%]",
};

export function EditorialOpeningHero({ slides }: EditorialOpeningHeroProps) {
  const { selectVaultFragrance } = useStore();
  const shouldReduceMotion = useReducedMotion();

  const sectionRef = useRef<HTMLElement | null>(null);
  const pointerStartX = useRef<number | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);

  useEffect(() => {
    const onVisibility = () => {
      setIsTabVisible(document.visibilityState === "visible");
    };
    document.addEventListener("visibilitychange", onVisibility);

    let observer: IntersectionObserver | null = null;
    if (sectionRef.current && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => setIsInView(entry.isIntersecting),
        { threshold: 0.05 }
      );
      observer.observe(sectionRef.current);
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      observer?.disconnect();
    };
  }, []);

  const canAutoPlay =
    !paused && !shouldReduceMotion && isInView && isTabVisible && slides.length > 1;

  useEffect(() => {
    if (!canAutoPlay) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [canAutoPlay, slides.length]);

  const activeSlide = slides[activeIndex] ?? slides[0];
  if (!activeSlide) return null;

  const priceAnchor = getPriceAnchor("50ml");

  const stepSlide = (delta: number) => {
    setActiveIndex((prev) => (prev + delta + slides.length) % slides.length);
  };

  const scrollToElement = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleExploreVault = () => {
    selectVaultFragrance(activeSlide.fragranceId);
    scrollToElement("vault");
  };

  const animateKenBurns = !shouldReduceMotion && isInView && isTabVisible;

  return (
    <section
      ref={sectionRef}
      id="atelier"
      aria-label="AROMANIA Luxury Extrait Campaign Showcase"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onPointerDown={(e) => {
        pointerStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (pointerStartX.current === null) return;
        const dx = e.clientX - pointerStartX.current;
        pointerStartX.current = null;
        if (Math.abs(dx) > 42) {
          stepSlide(dx < 0 ? 1 : -1);
        }
      }}
      className="relative h-[100svh] min-h-[680px] max-h-[1040px] w-full overflow-x-clip overflow-y-hidden bg-[#070708] touch-pan-y select-none"
    >
      {/* 1. Full-Viewport Seamless Crossfading Slides */}
      <AnimatePresence initial={false} mode="sync">
        <motion.div
          key={activeSlide.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          {activeSlide.variant === "couple-split" ? (
            <>
              {/* Warm Candlelit Obsidian Backdrop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#070708]"
                style={{
                  background: `radial-gradient(ellipse 68% 60% at 72% 46%, ${activeSlide.ambientHex} 0%, rgba(45, 29, 12, 0.24) 44%, #070708 100%)`,
                }}
              />

              {/* Left/Center-Left 100vh Couple Photography — Seamless Right Feather */}
              <motion.div
                initial={{ scale: 1 }}
                animate={{ scale: animateKenBurns ? 1.06 : 1 }}
                transition={{
                  duration: SLIDE_INTERVAL_MS / 1000,
                  ease: "linear",
                }}
                className="absolute inset-y-0 left-0 w-full will-change-transform md:w-[60%] md:[mask-image:linear-gradient(to_right,black_54%,rgba(0,0,0,0.68)_76%,transparent_100%)]"
              >
                <Image
                  src={activeSlide.primaryImageSrc}
                  alt={`${activeSlide.title} campaign`}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 62vw"
                  className={`h-full w-full object-cover ${SLIDE_FOCUS_CLASS[activeSlide.id]}`}
                />
              </motion.div>

              {/* Top & Bottom Obsidian Scrims for Floating Navbar and CTAs */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070708]/70 via-transparent to-[#070708]/95"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-[#070708] via-[#070708]/72 to-transparent md:hidden"
              />

              {/* Foreground Composition: Centered Bottom on Mobile, Right Adira Stage on Desktop */}
              <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl items-end justify-center px-5 pb-[184px] pt-24 sm:px-16 sm:pb-[152px] md:items-center md:justify-end md:px-20 md:pb-16">
                <div className="flex w-full items-center justify-center gap-6 md:w-[54%] md:justify-between lg:w-[52%]">
                  <motion.div
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                    className="max-w-sm text-center md:text-left"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#D4AF37] sm:text-[11px]">
                      {activeSlide.eyebrow}
                    </p>

                    <h1
                      style={{
                        fontSize: "clamp(2.65rem, 5.4vw, 4.9rem)",
                        lineHeight: 0.98,
                      }}
                      className="mt-2.5 font-serif font-normal tracking-tight text-[#F7F3EB]"
                    >
                      {activeSlide.title}
                    </h1>

                    {activeSlide.secondaryLabel && (
                      <p className="mt-1.5 font-serif text-lg italic tracking-wide text-[#F3E2B3]/90 sm:text-xl">
                        Featuring {activeSlide.secondaryLabel}
                      </p>
                    )}

                    <p className="mt-3 hidden max-w-sm text-sm leading-relaxed text-[#E6DED0] md:block">
                      {activeSlide.caption}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-center gap-4 md:mt-6 md:justify-start">
                      {/* Thin-Gold Circular Crest (Adira-Inspired) */}
                      <div className="hidden h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#0E0D0C]/75 text-center shadow-[0_0_24px_rgba(212,175,55,0.16)] backdrop-blur-md md:inline-flex">
                        <span className="text-[8px] font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                          {activeSlide.crestTopText ?? "UP TO"}
                        </span>
                        <span className="font-serif text-2xl font-medium leading-none text-[#F3E2B3]">
                          {activeSlide.crestHighlight ?? "35%"}
                        </span>
                        <span className="text-[8px] font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                          {activeSlide.crestBottomText ?? "OFF"}
                        </span>
                      </div>

                      <div className="tabular-nums inline-flex items-baseline gap-2 rounded-full border border-[rgba(212,175,55,0.3)] bg-[#070708]/72 px-3.5 py-1.5 backdrop-blur-md md:border-none md:bg-transparent md:p-0 md:backdrop-blur-none">
                        <span className="text-sm text-[#9E968A] line-through">
                          {formatINR(priceAnchor.mrp)}
                        </span>
                        <span className="font-serif text-2xl font-medium text-[#F7F3EB] sm:text-3xl">
                          {formatINR(priceAnchor.price)}
                        </span>
                        <span className="rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#070708]">
                          {priceAnchor.discountBadge}
                        </span>
                      </div>
                    </div>
                  </motion.div>

                  {/* Hero Illuminated Real Black Aura Bottle */}
                  {activeSlide.bottleImageSrc && (
                    <motion.div
                      initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.85, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="relative hidden aspect-[4/5] w-[225px] shrink-0 lg:block xl:w-[270px]"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.28)_0%,rgba(212,175,55,0.08)_46%,transparent_74%)] blur-2xl"
                      />
                      <div className="relative h-full w-full overflow-hidden [mask-image:radial-gradient(ellipse_62%_64%_at_50%_50%,black_32%,rgba(0,0,0,0.48)_62%,transparent_88%)]">
                        <Image
                          src={activeSlide.bottleImageSrc}
                          alt="Black Aura 25% Extrait bottle"
                          fill
                          sizes="270px"
                          className="scale-[1.06] object-cover object-center"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_66%_66%_at_50%_50%,transparent_44%,#070708_98%)]"
                        />
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Atmospheric Edge-to-Edge Color-Matched Underlay (Eliminates Desktop Side Voids) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden overflow-hidden md:block"
              >
                <Image
                  src={activeSlide.primaryImageSrc}
                  alt=""
                  fill
                  sizes="100vw"
                  className="scale-110 object-cover object-center opacity-55 brightness-[0.55] blur-2xl"
                />
              </div>

              {/* Crisp Primary Full-Height Campaign Photography */}
              <motion.div
                initial={{ scale: 1 }}
                animate={{ scale: animateKenBurns ? 1.06 : 1 }}
                transition={{
                  duration: SLIDE_INTERVAL_MS / 1000,
                  ease: "linear",
                }}
                className="absolute inset-0 will-change-transform md:left-[28%] md:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.86)_26%,black_48%,black_100%)]"
              >
                <Image
                  src={activeSlide.primaryImageSrc}
                  alt={`${activeSlide.title} campaign`}
                  fill
                  priority={activeIndex === 0}
                  sizes="100vw"
                  className={`h-full w-full object-cover ${SLIDE_FOCUS_CLASS[activeSlide.id]}`}
                />
              </motion.div>

              {/* Rich Directional Dark Vignettes (>= 4.5:1 Contrast) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070708]/75 via-transparent to-[#070708]/95"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-[#070708]/95 via-[#070708]/55 to-transparent md:block"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-[#070708] via-[#070708]/75 to-transparent md:hidden"
              />

              {/* Mina-Inspired Editorial Lockup */}
              <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl items-end justify-center px-5 pb-[184px] pt-24 sm:px-16 sm:pb-[152px] md:items-center md:justify-start md:px-20 md:pb-16">
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                  className="max-w-lg text-center md:text-left"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#D4AF37] sm:text-[11px]">
                    {activeSlide.eyebrow}
                  </p>

                  <h1
                    style={{
                      fontSize: "clamp(2.7rem, 5.8vw, 5.2rem)",
                      lineHeight: 0.98,
                    }}
                    className="mt-2.5 font-serif font-normal tracking-tight text-[#F7F3EB]"
                  >
                    {activeSlide.title}
                  </h1>

                  <p className="mt-3.5 hidden max-w-md text-sm leading-relaxed text-[#E6DED0] md:block sm:text-base">
                    {activeSlide.caption}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-4 md:mt-6 md:justify-start">
                    {activeSlide.crestHighlight && (
                      <div className="hidden h-[76px] w-[76px] shrink-0 flex-col items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#0E0D0C]/75 text-center backdrop-blur-md md:inline-flex">
                        <span className="text-[8px] font-medium uppercase tracking-[0.18em] text-[#D4AF37]">
                          {activeSlide.crestTopText ?? "UP TO"}
                        </span>
                        <span className="font-serif text-xl font-medium leading-none text-[#F3E2B3]">
                          {activeSlide.crestHighlight}
                        </span>
                        <span className="text-[8px] font-medium uppercase tracking-[0.18em] text-[#D4AF37]">
                          {activeSlide.crestBottomText ?? "OFF"}
                        </span>
                      </div>
                    )}

                    <div className="tabular-nums inline-flex items-baseline gap-2.5 rounded-full border border-[rgba(212,175,55,0.3)] bg-[#070708]/72 px-3.5 py-1.5 backdrop-blur-md md:border-none md:bg-transparent md:p-0 md:backdrop-blur-none">
                      <span className="text-sm text-[#9E968A] line-through">
                        {formatINR(priceAnchor.mrp)}
                      </span>
                      <span className="font-serif text-2xl font-medium text-[#F7F3EB] sm:text-3xl">
                        {formatINR(priceAnchor.price)}
                      </span>
                      <span className="rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#070708]">
                        {priceAnchor.discountBadge}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* 2. Left & Right Viewport Edge Arrows (Desktop / Tablet) */}
      <button
        type="button"
        onClick={() => stepSlide(-1)}
        aria-label="Previous campaign slide"
        className="absolute left-5 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.34)] bg-[#070708]/68 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:bg-[#0E0D0C]/90 sm:flex"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => stepSlide(1)}
        aria-label="Next campaign slide"
        className="absolute right-5 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.34)] bg-[#070708]/68 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:bg-[#0E0D0C]/90 sm:flex"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {/* 3. Persistent Bottom-Center Floating CTAs + Mobile Progress Track */}
      <div className="pointer-events-none absolute inset-x-0 bottom-11 z-30 flex flex-col items-center px-5 sm:bottom-14">
        {/* Compact Slide Progress Bars (Mobile) */}
        <div
          role="tablist"
          aria-label="Mobile campaign slides"
          className="pointer-events-auto mb-3 flex items-center justify-center gap-2 sm:hidden"
        >
          {slides.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={`mob-${item.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Select ${item.title}`}
                onClick={() => setActiveIndex(idx)}
                className="py-2 focus:outline-none"
              >
                <span className="relative block h-[2px] w-8 overflow-hidden rounded-full bg-[#F7F3EB]/25">
                  {active && (
                    <motion.span
                      key={`mob-fill-${activeIndex}-${canAutoPlay}`}
                      initial={{ scaleX: canAutoPlay ? 0 : 1 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: canAutoPlay ? SLIDE_INTERVAL_MS / 1000 : 0.25,
                        ease: "linear",
                      }}
                      style={{ transformOrigin: "left center" }}
                      className="absolute inset-0 bg-gradient-to-r from-[#D4AF37] to-[#F3E2B3]"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="pointer-events-auto flex w-full max-w-xl flex-col items-center justify-center gap-2.5 sm:w-auto sm:flex-row sm:gap-3.5">
          <button
            type="button"
            onClick={handleExploreVault}
            className="gold-button inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] shadow-[0_14px_34px_rgba(212,175,55,0.28)] sm:w-auto"
          >
            <span>EXPLORE THE VAULT</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => scrollToElement("discovery")}
            className="tabular-nums inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[rgba(212,175,55,0.45)] bg-[#070708]/70 px-7 py-3 text-[11px] font-medium uppercase tracking-[0.16em] text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:bg-[#0E0D0C]/90 sm:w-auto"
          >
            TRY 2 TESTERS • ₹258
          </button>
        </div>
      </div>

      {/* 4. Desktop Razor-Thin Animated Slide Progress Bars (Bottom-Left) */}
      <div
        role="tablist"
        aria-label="Campaign slides"
        className="absolute bottom-5 left-8 z-30 hidden items-center gap-2.5 sm:flex lg:left-12"
      >
        <span className="tabular-nums mr-1.5 text-[10px] font-medium tracking-[0.22em] text-[#9E968A]">
          0{activeIndex + 1} / 0{slides.length}
        </span>
        {slides.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={`desk-${item.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Select ${item.title}`}
              onClick={() => setActiveIndex(idx)}
              className="py-2 focus:outline-none"
            >
              <span className="relative block h-[2px] w-12 overflow-hidden rounded-full bg-[#F7F3EB]/22">
                {active && (
                  <motion.span
                    key={`desk-fill-${activeIndex}-${canAutoPlay}`}
                    initial={{ scaleX: canAutoPlay ? 0 : 1 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: canAutoPlay ? SLIDE_INTERVAL_MS / 1000 : 0.25,
                      ease: "linear",
                    }}
                    style={{ transformOrigin: "left center" }}
                    className="absolute inset-0 bg-gradient-to-r from-[#D4AF37] to-[#F3E2B3]"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* 5. Bottom-Center Minimal Scroll Cue */}
      <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-30 flex justify-center sm:bottom-3.5">
        <button
          type="button"
          onClick={() => scrollToElement("vault")}
          aria-label="Scroll to The Fragrance Vault"
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 text-[9px] font-medium uppercase tracking-[0.34em] text-[#9E968A] transition-colors hover:text-[#F3E2B3]"
        >
          <span>SCROLL</span>
          <ChevronDown
            className={`h-3.5 w-3.5 text-[#D4AF37] ${
              shouldReduceMotion ? "" : "animate-bounce"
            }`}
          />
        </button>
      </div>
    </section>
  );
}
