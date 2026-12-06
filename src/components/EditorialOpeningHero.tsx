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
      className="relative h-[100svh] min-h-[600px] max-h-[1040px] w-full overflow-x-clip overflow-y-hidden bg-[#070708] touch-pan-y select-none"
    >
      {/* 1. 6 Clean Full-Screen Campaign Slides (Models Hold the Real Aromania Bottles) */}
      <AnimatePresence initial={false} mode="sync">
        <motion.div
          key={activeSlide.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          {/* Scent-Matched Ambient Obsidian Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#070708]"
            style={{
              background: `radial-gradient(ellipse 68% 60% at 72% 46%, ${activeSlide.ambientHex} 0%, rgba(20, 16, 12, 0.36) 46%, #070708 100%)`,
            }}
          />

          {/* Left/Center-Left Full-Height Portrait — Seamless Right Feather on Desktop */}
          <motion.div
            initial={{ scale: 1 }}
            animate={{ scale: animateKenBurns ? 1.05 : 1 }}
            transition={{
              duration: SLIDE_INTERVAL_MS / 1000,
              ease: "linear",
            }}
            className="absolute inset-y-0 left-0 w-full will-change-transform md:w-[58%] md:[mask-image:linear-gradient(to_right,black_64%,rgba(0,0,0,0.68)_82%,transparent_100%)]"
          >
            <Image
              ref={activeIndex === 0 ? heroImgRef : undefined}
              src={activeSlide.primaryImageSrc}
              alt={`${activeSlide.title} featuring ${activeSlide.secondaryLabel}`}
              fill
              loading="eager"
              fetchPriority={activeIndex === 0 ? "high" : "auto"}
              decoding={activeIndex === 0 ? "sync" : "async"}
              sizes="(max-width: 768px) 100vw, 60vw"
              onLoad={() => {
                if (activeIndex === 0) {
                  setSlideOneReady(true);
                }
              }}
              className="h-full w-full object-cover object-[50%_15%] md:object-[50%_18%]"
            />
          </motion.div>

          {/* Top & Bottom Obsidian Scrims for Floating Navbar and Contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070708]/72 via-transparent to-[#070708]/95"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[#070708] via-[#070708]/72 to-transparent md:hidden"
          />

          {/* Foreground Right Editorial Panel on Desktop / High-Contrast Frosted Lower Panel on Mobile */}
          <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl items-end justify-center px-4 pb-[calc(8.25rem+env(safe-area-inset-bottom))] pt-20 sm:px-16 md:items-center md:justify-end md:px-20 md:pb-16 lg:px-24">
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[360px] rounded-2xl border border-[rgba(212,175,55,0.22)] bg-[#070708]/82 px-4 py-2.5 text-center shadow-[0_14px_40px_rgba(0,0,0,0.65)] backdrop-blur-md md:w-[44%] md:max-w-lg md:rounded-none md:border-none md:bg-transparent md:p-0 md:text-left md:shadow-none md:backdrop-blur-none"
            >
              <p className="text-[9px] font-semibold uppercase tracking-[0.26em] text-[#D4AF37] min-[390px]:text-[10px] sm:text-[11px] sm:tracking-[0.34em]">
                {activeSlide.eyebrow}
              </p>

              <h1 className="mt-1 font-serif text-[1.9rem] font-normal leading-[0.98] tracking-tight text-[#F7F3EB] min-[390px]:text-[2.25rem] sm:mt-2.5 md:text-[3.75rem] lg:text-[4.85rem]">
                {activeSlide.title}
              </h1>

              <p className="mt-0.5 font-serif text-sm italic tracking-wide text-[#F3E2B3]/90 min-[390px]:text-base sm:mt-2 sm:text-xl lg:text-2xl">
                Featuring {activeSlide.secondaryLabel}
              </p>

              <p className="mt-3.5 hidden max-w-md text-sm leading-relaxed text-[#E6DED0] md:block lg:text-base">
                {activeSlide.caption}
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-center gap-4 md:mt-6 md:justify-start">
                {/* Thin-Gold Circular Crest (Desktop) */}
                <div className="hidden h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#0E0D0C]/75 text-center shadow-[0_0_24px_rgba(212,175,55,0.16)] backdrop-blur-md md:inline-flex">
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
                  <span className="text-xs text-[#9E968A] line-through min-[390px]:text-sm">
                    {formatINR(priceAnchor.mrp)}
                  </span>
                  <span className="font-serif text-xl font-medium text-[#F7F3EB] min-[390px]:text-2xl sm:text-3xl">
                    {formatINR(priceAnchor.price)}
                  </span>
                  <span className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#070708] min-[390px]:px-2.5 min-[390px]:text-[10px]">
                    {priceAnchor.discountBadge}
                  </span>
                </div>
              </div>

              {/* Clean Inline Shop Link (Desktop & Tablet >=768px) */}
              <div className="mt-4 hidden md:block">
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

      {/* 3. Persistent Safe-Area Bottom CTAs & Mobile 6-Slide Progress Track */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-center px-4 sm:bottom-14 sm:px-6 md:pb-0">
        <div className="pointer-events-auto flex w-full max-w-[360px] flex-col items-center justify-center gap-1.5 sm:w-auto sm:max-w-xl sm:flex-row sm:gap-3.5">
          <button
            type="button"
            onClick={handleExploreVault}
            className="gold-button inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-7 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] shadow-[0_14px_34px_rgba(212,175,55,0.28)] sm:min-h-[46px] sm:w-auto sm:py-3"
          >
            <span>EXPLORE THE VAULT</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => scrollToElement("discovery")}
            className="tabular-nums inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[rgba(212,175,55,0.45)] bg-[#070708]/78 px-7 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:bg-[#0E0D0C]/90 sm:min-h-[46px] sm:w-auto sm:py-3"
          >
            TRY 2 TESTERS • ₹258
          </button>
        </div>

        {/* Mobile Slim 6-Bar Slide Progress Track */}
        <div
          role="tablist"
          aria-label="Mobile campaign slides"
          className="pointer-events-auto mt-1.5 flex items-center justify-center gap-1.5 sm:hidden"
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
                className="py-1.5 focus:outline-none"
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

      {/* 4. Desktop Razor-Thin Animated 6-Slide Progress Track (Bottom-Left) */}
      <div
        role="tablist"
        aria-label="Campaign slides"
        className="absolute bottom-5 left-8 z-30 hidden items-center gap-2 sm:flex lg:left-12"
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

      {/* 5. Desktop Minimal Scroll Cue */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3.5 z-30 hidden justify-center sm:flex">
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
