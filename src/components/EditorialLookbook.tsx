"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { ResolvedCampaignSlide } from "@/lib/resolveMedia";

interface EditorialLookbookProps {
  slides: ResolvedCampaignSlide[];
}

export function EditorialLookbook({ slides }: EditorialLookbookProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const pointerStartX = useRef<number | null>(null);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const slide = slides[activeIndex] ?? slides[0];
  if (!slide) return null;

  const stepSlide = (delta: number) => {
    setActiveIndex((prev) => (prev + delta + slides.length) % slides.length);
  };

  return (
    <section
      id="lookbook"
      className="scroll-mt-24 border-b border-[rgba(212,175,55,0.16)] bg-[#0E0D0C]/45 py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.32em] text-[#D4AF37]">
              Editorial Campaign
            </p>
            <h2 className="mt-2 font-serif text-3xl font-normal text-[#F7F3EB] sm:text-5xl">
              Crafted for{" "}
              <span className="italic text-[#F3E2B3]">Presence</span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepSlide(-1)}
              aria-label="Previous campaign slide"
              className="rounded-full border border-[rgba(212,175,55,0.26)] bg-[#070708] p-2.5 text-[#F3E2B3] transition-colors hover:border-[#D4AF37]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => stepSlide(1)}
              aria-label="Next campaign slide"
              className="rounded-full border border-[rgba(212,175,55,0.26)] bg-[#070708] p-2.5 text-[#F3E2B3] transition-colors hover:border-[#D4AF37]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Full-Bleed Campaign Carousel with 7s Ken Burns, Touch Swipe & 6s Auto-Advance */}
        <div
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
          className="relative mt-8 touch-pan-y overflow-hidden rounded-3xl border border-[rgba(212,175,55,0.24)] bg-[#070708]"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={{ opacity: 0.25 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.25 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="relative flex min-h-[460px] w-full items-end md:min-h-[520px] md:items-center md:justify-end"
            >
              {/* Full-Bleed Background Visual with 7s Ken Burns Zoom */}
              <div className="absolute inset-0 overflow-hidden">
                <div className="animate-kenburns relative h-full w-full">
                  <Image
                    src={slide.imageSrc}
                    alt={slide.headline}
                    fill
                    sizes="(max-width: 1200px) 100vw, 1152px"
                    className="scale-[1.11] object-cover object-left md:object-center"
                  />
                </div>
              </div>

              {/* Clean Gradient Scrims: Bottom on 390px Mobile, Right-Side Dark Negative Space on Desktop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070708] via-[#070708]/78 to-transparent md:bg-gradient-to-l md:from-[#070708]/95 md:via-[#070708]/80 md:to-transparent"
              />

              {/* Headline & CTA Strictly in Right-Side Dark Space (Desktop) / Bottom Scrim (Mobile) */}
              <div className="relative z-10 w-full p-6 sm:p-10 md:w-1/2 lg:w-[46%] lg:pr-12">
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
                  {slide.eyebrow}
                </p>
                <h3 className="mt-3 font-serif text-3xl leading-tight text-[#F7F3EB] sm:text-4xl lg:text-5xl">
                  {slide.headline}
                </h3>
                <p className="mt-3 text-xs leading-relaxed text-[#9E968A] sm:text-sm">
                  {slide.subtitle}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/product/${slide.fragranceId}`}
                    className="gold-button inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em]"
                  >
                    <span>{slide.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* Slide Indicators */}
                <div className="mt-7 flex items-center gap-2">
                  {slides.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Select campaign slide ${idx + 1}`}
                      className={`h-1 rounded-full transition-all ${
                        idx === activeIndex
                          ? "w-10 bg-[#D4AF37]"
                          : "w-4 bg-[rgba(212,175,55,0.28)] hover:bg-[#D4AF37]/60"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
