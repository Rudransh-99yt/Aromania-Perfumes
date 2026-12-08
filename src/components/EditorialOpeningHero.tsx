"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatINR, getPriceAnchor } from "@/lib/pricing";
import type { HeroCarouselSlide } from "@/lib/resolveMedia";

interface EditorialOpeningHeroProps {
  slides: HeroCarouselSlide[];
}

const SLIDE_INTERVAL_MS = 5000;

const HERO_IMAGE_POSITION_CLASS: Record<HeroCarouselSlide["id"], string> = {
  "black-aura": "object-[50%_24%] lg:object-[50%_18%]",
  "floral-bloom": "object-[50%_20%] lg:object-[50%_18%]",
  "fresh-breeze": "object-[50%_18%] lg:object-[50%_18%]",
  "vanilla-coffee": "object-[50%_16%] lg:object-[50%_18%]",
  "silky-smooth": "object-[50%_18%] lg:object-[50%_18%]",
  "white-oud": "object-[50%_22%] lg:object-[50%_18%]",
};

export function EditorialOpeningHero({ slides }: EditorialOpeningHeroProps) {
  const { selectVaultFragrance } = useStore();
  const shouldReduceMotion = useReducedMotion();

  const sectionRef = useRef<HTMLElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const prefetchedSlidesRef = useRef<Set<string>>(new Set());
  const pointerStart = useRef<{ x: number; y: number } | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [slideOneReady, setSlideOneReady] = useState(false);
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

    const readyTimers: number[] = [];
    if (heroImgRef.current?.complete && heroImgRef.current.naturalWidth > 0) {
      readyTimers.push(window.setTimeout(() => setSlideOneReady(true), 0));
    }
    readyTimers.push(window.setTimeout(() => setSlideOneReady(true), 400));

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      readyTimers.forEach((id) => window.clearTimeout(id));
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!slideOneReady || slides.length <= 1) return;

    let cancelled = false;
    const queue = slides.slice(1).map((s) => s.primaryImageSrc);

    const prefetchSequentially = async () => {
      for (const src of queue) {
        if (cancelled) return;
        if (prefetchedSlidesRef.current.has(src)) continue;

        await new Promise<void>((resolve) => {
          const img = new window.Image();
          img.decoding = "async";
          img.onload = () => {
            prefetchedSlidesRef.current.add(src);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = src;
        });
      }
    };

    void prefetchSequentially();

    return () => {
      cancelled = true;
    };
  }, [slideOneReady, slides]);

  const canAutoPlay =
    !paused && !shouldReduceMotion && isInView && isTabVisible && slides.length > 1;

  useEffect(() => {
    if (!canAutoPlay) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [canAutoPlay, activeIndex, slides.length]);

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
  const mobileImagePositionClass =
    HERO_IMAGE_POSITION_CLASS[activeSlide.id] ??
    "object-[50%_22%] lg:object-[50%_18%]";

  return (
    <section
      ref={sectionRef}
      id="hero"
      aria-label="AROMANIA Luxury Extrait Campaign Showcase"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setPaused(false);
        }
      }}
      onPointerDown={(e) => {
        pointerStart.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerCancel={() => {
        pointerStart.current = null;
      }}
      onPointerUp={(e) => {
        if (!pointerStart.current) return;
        const dx = e.clientX - pointerStart.current.x;
        const dy = e.clientY - pointerStart.current.y;
        pointerStart.current = null;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          stepSlide(dx < 0 ? 1 : -1);
        }
      }}
      className="relative flex h-[100svh] min-h-[640px] max-h-[940px] w-full flex-col overflow-x-clip overflow-y-hidden bg-[#070708] pt-[64px] touch-pan-y select-none lg:block lg:min-h-[600px] lg:max-h-[1040px] lg:pt-0"
    >
      {/* 1. 6 Clean Campaign Slides — Dedicated Vertical Stage on Mobile (< lg), Full-Screen Feathered Split on Desktop (lg:+) */}
      <div className="relative min-h-0 w-full flex-1 overflow-hidden lg:static lg:flex-none">
        <AnimatePresence initial={false} mode="sync">
          <motion.div
            key={activeSlide.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            {/* Scent-Matched Ambient Obsidian Backdrop (Desktop lg:+) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hidden bg-[#070708] lg:block"
              style={{
                background: `radial-gradient(ellipse 68% 60% at 72% 46%, ${activeSlide.ambientHex} 0%, rgba(20, 16, 12, 0.36) 46%, #070708 100%)`,
              }}
            />

            {/* Portrait Stage — Unobstructed on Mobile (< lg), Left 58% Feathered Split on Desktop (lg:+) */}
            <motion.div
              initial={{ scale: 1 }}
              animate={{ scale: animateKenBurns ? 1.05 : 1 }}
              transition={{
                duration: SLIDE_INTERVAL_MS / 1000,
                ease: "linear",
              }}
              className="relative mx-auto h-full w-full max-w-[520px] will-change-transform lg:absolute lg:inset-y-0 lg:left-0 lg:mx-0 lg:w-[58%] lg:max-w-none lg:[mask-image:linear-gradient(to_right,black_64%,rgba(0,0,0,0.68)_82%,transparent_100%)]"
            >
              <Image
                ref={activeIndex === 0 ? heroImgRef : undefined}
                src={activeSlide.primaryImageSrc}
                alt={`${activeSlide.title} featuring ${activeSlide.secondaryLabel}`}
                fill
                loading="eager"
                fetchPriority={activeIndex === 0 ? "high" : "auto"}
                decoding={activeIndex === 0 ? "sync" : "async"}
                sizes="(max-width: 1023px) 100vw, 60vw"
                onLoad={() => {
                  if (activeIndex === 0) {
                    setSlideOneReady(true);
                  }
                }}
                className={`h-full w-full object-cover ${mobileImagePositionClass}`}
              />
            </motion.div>

            {/* Mobile (< lg): Subtle bottom 16% melt into pure obsidian — never covers bottle or label */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[16%] bg-gradient-to-t from-[#070708] via-[#070708]/40 to-transparent lg:hidden"
            />

            {/* Desktop (lg:+): Top & Bottom Obsidian Scrims */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hidden bg-gradient-to-b from-[#070708]/72 via-transparent to-[#070708]/95 lg:block"
            />

            {/* Desktop (lg:+): Foreground Right Editorial Panel */}
            <div className="relative z-10 mx-auto hidden h-full w-full max-w-7xl items-center justify-end px-20 pb-16 pt-20 lg:flex lg:px-24">
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="w-[44%] max-w-lg text-left"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-[#D4AF37]">
                  {activeSlide.eyebrow}
                </p>

                <h1 className="mt-2.5 font-serif text-[3.75rem] font-normal leading-[0.98] tracking-tight text-[#F7F3EB] lg:text-[4.85rem]">
                  {activeSlide.title}
                </h1>

                <p className="mt-2 font-serif text-xl italic tracking-wide text-[#F3E2B3]/90 lg:text-2xl">
                  Featuring {activeSlide.secondaryLabel}
                </p>

                <p className="mt-3.5 max-w-md text-sm leading-relaxed text-[#E6DED0] lg:text-base">
                  {activeSlide.caption}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-start gap-4">
                  {/* Thin-Gold Circular Crest (Desktop) */}
                  <div className="inline-flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#0E0D0C]/75 text-center shadow-[0_0_24px_rgba(212,175,55,0.16)] backdrop-blur-md">
                    <span className="text-[8px] font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                      {activeSlide.crestTopText}
                    </span>
                    <span className="font-serif text-2xl font-medium leading-none text-[#F3E2B3]">
                      {activeSlide.crestHighlight}
                    </span>
                    <span className="text-[8px] font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
                      {activeSlide.crestBottomText}
                    </span>
                  </div>

                  <div className="tabular-nums inline-flex items-baseline gap-2.5">
                    <span className="text-sm text-[#9E968A] line-through">
                      {formatINR(priceAnchor.mrp)}
                    </span>
                    <span className="font-serif text-3xl font-medium text-[#F7F3EB]">
                      {formatINR(priceAnchor.price)}
                    </span>
                    <span className="rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#070708]">
                      {priceAnchor.discountBadge}
                    </span>
                  </div>
                </div>

                {/* Clean Inline Shop Link (Desktop) */}
                <div className="mt-4">
                  <Link
                    href={`/product/${activeSlide.fragranceId}`}
                    className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-[#F3E2B3] transition-colors hover:text-[#D4AF37]"
                  >
                    <span className="border-b border-[#D4AF37]/50 pb-0.5">
                      Shop {activeSlide.secondaryLabel}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#D4AF37]" />
                  </Link>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Minimal Mobile Swipe/Tap Edge Affordance (< lg) — Sits on outer background edges */}
        <button
          type="button"
          onClick={() => stepSlide(-1)}
          aria-label="Previous campaign slide"
          className="absolute left-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#070708]/45 text-[#F3E2B3]/80 backdrop-blur-sm transition-colors hover:border-[#D4AF37]/50 hover:text-[#F7F3EB] lg:hidden"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => stepSlide(1)}
          aria-label="Next campaign slide"
          className="absolute right-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#070708]/45 text-[#F3E2B3]/80 backdrop-blur-sm transition-colors hover:border-[#D4AF37]/50 hover:text-[#F7F3EB] lg:hidden"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 2. Mobile-Only Pure Obsidian Bottom Editorial Panel (< lg, Zero Overlay Card Box) */}
      <div className="shrink-0 bg-[#070708] px-4 pt-1.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] text-center lg:hidden">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
          {activeSlide.eyebrow}
        </p>

        <h1 className="mt-0.5 font-serif text-[32px] font-normal leading-[1.06] tracking-tight text-[#F7F3EB]">
          {activeSlide.title}
        </h1>

        <p className="mt-0.5 font-serif text-[13px] italic text-[#DDD6C8]/80">
          Featuring {activeSlide.secondaryLabel}
        </p>

        <div className="mt-2 flex items-center justify-center gap-2.5">
          <div className="tabular-nums inline-flex items-baseline gap-2">
            <span className="text-xs text-[#9E968A] line-through">
              {formatINR(priceAnchor.mrp)}
            </span>
            <span className="font-serif text-[22px] font-medium leading-none text-[#F7F3EB]">
              {formatINR(priceAnchor.price)}
            </span>
            <span className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#070708]">
              {priceAnchor.discountBadge}
            </span>
          </div>

          <span aria-hidden="true" className="text-xs text-[#D4AF37]/45">
            •
          </span>

          <Link
            href={`/product/${activeSlide.fragranceId}`}
            className="inline-flex items-center gap-1 border-b border-[#D4AF37]/45 pb-0.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#F3E2B3] transition-colors hover:text-[#D4AF37]"
          >
            <span>Shop</span>
            <ArrowRight className="h-3 w-3 text-[#D4AF37]" />
          </Link>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExploreVault}
            className="gold-button inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[10.5px] font-semibold uppercase tracking-[0.12em] shadow-[0_10px_28px_rgba(212,175,55,0.24)]"
          >
            <span>EXPLORE VAULT</span>
            <ArrowRight className="h-3 w-3 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => scrollToElement("discovery")}
            className="tabular-nums inline-flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-full border border-[rgba(212,175,55,0.45)] bg-[#0E0D0C] px-3 text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#F3E2B3] transition-colors hover:border-[#D4AF37]"
          >
            2 TESTERS • ₹258
          </button>
        </div>

        {/* Mobile 6-Segment Progress Bar */}
        <div
          role="tablist"
          aria-label="Mobile campaign slides"
          className="mt-2.5 flex items-center justify-center gap-1.5"
        >
          {slides.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={`mob-${item.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Select ${item.title} (${item.secondaryLabel})`}
                onClick={() => setActiveIndex(idx)}
                className="py-1 focus:outline-none"
              >
                <span className="relative block h-[2px] w-7 overflow-hidden rounded-full bg-[#F7F3EB]/25">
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
      </div>

      {/* 3. Desktop Left & Right Viewport Edge Arrows (lg:+) */}
      <button
        type="button"
        onClick={() => stepSlide(-1)}
        aria-label="Previous campaign slide"
        className="absolute left-5 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.34)] bg-[#070708]/68 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:bg-[#0E0D0C]/90 lg:flex"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => stepSlide(1)}
        aria-label="Next campaign slide"
        className="absolute right-5 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.34)] bg-[#070708]/68 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:bg-[#0E0D0C]/90 lg:flex"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {/* 4. Desktop Persistent Bottom CTAs (lg:+) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-14 z-30 hidden flex-col items-center px-6 lg:flex">
        <div className="pointer-events-auto flex w-auto max-w-xl flex-row items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={handleExploreVault}
            className="gold-button inline-flex min-h-[46px] w-auto items-center justify-center gap-2 rounded-full px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] shadow-[0_14px_34px_rgba(212,175,55,0.28)]"
          >
            <span>EXPLORE THE VAULT</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => scrollToElement("discovery")}
            className="tabular-nums inline-flex min-h-[46px] w-auto items-center justify-center gap-2 rounded-full border border-[rgba(212,175,55,0.45)] bg-[#070708]/78 px-7 py-3 text-[11px] font-medium uppercase tracking-[0.16em] text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:bg-[#0E0D0C]/90"
          >
            TRY 2 TESTERS • ₹258
          </button>
        </div>
      </div>

      {/* 5. Desktop Razor-Thin Animated 6-Slide Progress Track (Bottom-Left, lg:+) */}
      <div
        role="tablist"
        aria-label="Campaign slides"
        className="absolute bottom-5 left-8 z-30 hidden items-center gap-2 lg:left-12 lg:flex"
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
              aria-label={`Select ${item.title} (${item.secondaryLabel})`}
              onClick={() => setActiveIndex(idx)}
              className="py-2 focus:outline-none"
            >
              <span className="relative block h-[2px] w-10 overflow-hidden rounded-full bg-[#F7F3EB]/22">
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

      {/* 6. Desktop Minimal Scroll Cue (lg:+) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3.5 z-30 hidden justify-center lg:flex">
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
