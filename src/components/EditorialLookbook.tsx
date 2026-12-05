"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { ResolvedCampaignSlide } from "@/lib/resolveMedia";

interface EditorialLookbookProps {
  slides: ResolvedCampaignSlide[];
}

export function EditorialLookbook({ slides }: EditorialLookbookProps) {
  const shouldReduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const pointerStartX = useRef<number | null>(null);

  useEffect(() => {
    const onVisibility = () => {
      setTabVisible(document.visibilityState === "visible");
    };
    document.addEventListener("visibilitychange", onVisibility);

    let observer: IntersectionObserver | null = null;
    if (sectionRef.current && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => setInView(entry.isIntersecting),
        { threshold: 0.05 }
      );
      observer.observe(sectionRef.current);
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (paused || !inView || !tabVisible || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, inView, tabVisible, slides.length]);

  const slide = slides[activeIndex] ?? slides[0];
  if (!slide) return null;

  const stepSlide = (delta: number) => {
    setActiveIndex((prev) => (prev + delta + slides.length) % slides.length);
  };

  return (
    <section
      ref={sectionRef}
      id="lookbook"
      aria-label="Aromania Editorial Campaign Showcase"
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
      className="relative w-full min-h-[75vh] overflow-x-clip overflow-y-hidden scroll-mt-24 touch-pan-y border-b border-[rgba(212,175,55,0.16)] bg-[#070708] md:min-h-[86vh]"
    >
      {/* Full-Bleed Edge-to-Edge Widescreen Campaign Photography */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`media-${slide.id}`}
          initial={shouldReduceMotion ? false : { opacity: 0.28 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0.25 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 overflow-hidden"
        >
          <div
            className={`relative h-full w-full ${
              shouldReduceMotion ? "" : "animate-kenburns"
            }`}
          >
            <Image
              src={slide.imageSrc}
              alt={`${slide.scentName} — ${slide.headline}`}
              fill
              priority={activeIndex === 0}
              sizes="100vw"
              className="h-full w-full object-cover object-[64%_28%] md:object-[68%_32%]"
            />
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Rich Dark Left-and-Bottom Luxury Vignette Scrim (>= 4.5:1 Contrast) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070708]/95 via-[#070708]/68 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070708]/95 via-[#070708]/30 to-[#070708]/35"
      />

      {/* Magazine-Grade Left Composition Overlay */}
      <div className="relative z-10 mx-auto flex min-h-[75vh] w-full max-w-6xl items-end px-6 pb-20 pt-24 sm:px-10 md:min-h-[86vh] md:items-center md:px-16 md:py-24 lg:px-20">
        <AnimatePresence mode="wait">
          <motion.div
            key={`copy-${slide.id}`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#D4AF37] sm:text-[11px]">
              25% EXTRAIT DE PARFUM
            </p>
            <h2 className="mt-3 font-serif text-4xl font-normal leading-[1.02] tracking-tight text-[#F7F3EB] sm:text-6xl lg:text-7xl">
              {slide.scentName}
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#E7E0D4] sm:text-base">
              {slide.subtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={`/product/${slide.fragranceId}`}
                className="gold-button inline-flex min-h-[44px] items-center gap-2.5 rounded-full px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] shadow-[0_12px_34px_rgba(212,175,55,0.28)]"
              >
                <span>SHOP NOW</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <span className="inline-flex min-h-[40px] items-center rounded-full border border-[rgba(212,175,55,0.42)] bg-[#070708]/80 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#F3E2B3] backdrop-blur-md">
                UP TO 35% OFF
              </span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Screen-Edge Dark-Frosted Circular Navigation Arrows */}
      <button
        type="button"
        onClick={() => stepSlide(-1)}
        aria-label="Previous campaign slide"
        className="absolute left-3 top-[36%] z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.34)] bg-[#070708]/72 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:bg-[#0E0D0C]/90 sm:left-6 sm:h-11 sm:w-11 md:top-1/2"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => stepSlide(1)}
        aria-label="Next campaign slide"
        className="absolute right-3 top-[36%] z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.34)] bg-[#070708]/72 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:bg-[#0E0D0C]/90 sm:right-6 sm:h-11 sm:w-11 md:top-1/2"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {/* Bottom Sleek Hairline Progress Indicators */}
      <div
        role="tablist"
        aria-label="Campaign slides"
        className="absolute inset-x-0 bottom-5 z-20 flex items-center justify-center gap-2 sm:bottom-7"
      >
        {slides.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveIndex(idx)}
              aria-label={`Select campaign ${item.scentName}`}
              className="group flex items-center py-3 focus:outline-none"
            >
              <span
                className={`block h-[2px] rounded-full transition-all duration-300 ${
                  active
                    ? "w-12 bg-[#D4AF37]"
                    : "w-6 bg-[#F7F3EB]/30 group-hover:bg-[#F3E2B3]/65"
                }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
