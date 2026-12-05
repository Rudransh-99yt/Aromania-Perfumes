"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { FRAGRANCES, FragranceId } from "@/config/storeConfig";
import { useStore } from "@/context/StoreContext";
import type { EditorialDeckCard } from "@/lib/resolveMedia";

interface EditorialOpeningHeroProps {
  cards: EditorialDeckCard[];
}

const DECK_ANGLES = [-3, -2, -1, 0, 1, 2, 3];

export function EditorialOpeningHero({ cards }: EditorialOpeningHeroProps) {
  const { selectVaultFragrance } = useStore();
  const shouldReduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);

  const [fanned, setFanned] = useState(false);
  const [settled, setSettled] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(1280);
  const [isActiveInView, setIsActiveInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);

  const isFanned = Boolean(shouldReduceMotion) || fanned;
  const isSettled = Boolean(shouldReduceMotion) || settled;

  useEffect(() => {
    const syncWidth = () => setViewportWidth(window.innerWidth);
    const rafId = window.requestAnimationFrame(syncWidth);
    window.addEventListener("resize", syncWidth, { passive: true });

    const onVisibility = () => {
      setIsTabVisible(document.visibilityState === "visible");
    };
    document.addEventListener("visibilitychange", onVisibility);

    let observer: IntersectionObserver | null = null;
    if (sectionRef.current && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          setIsActiveInView(entry.isIntersecting);
        },
        { threshold: 0.02 }
      );
      observer.observe(sectionRef.current);
    }

    let fanTimer: number | undefined;
    let settleTimer: number | undefined;

    if (!shouldReduceMotion) {
      fanTimer = window.setTimeout(() => setFanned(true), 180);
      // Retire entrance stagger delays once deck fan completes so hovers stay instantaneous (0ms)
      settleTimer = window.setTimeout(() => setSettled(true), 1180);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncWidth);
      document.removeEventListener("visibilitychange", onVisibility);
      observer?.disconnect();
      if (fanTimer !== undefined) window.clearTimeout(fanTimer);
      if (settleTimer !== undefined) window.clearTimeout(settleTimer);
    };
  }, [shouldReduceMotion]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const deckParallaxY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const deckParallaxOpacity = useTransform(
    scrollYProgress,
    [0, 0.8, 1],
    [1, 0.94, 0.45]
  );
  const bokehGlowY = useTransform(scrollYProgress, [0, 1], [0, -32]);
  const threadScaleY = useTransform(scrollYProgress, [0, 0.65], [0.35, 1]);
  const dropletY = useTransform(scrollYProgress, [0, 0.72], [0, 44]);
  const dropletScale = useTransform(scrollYProgress, [0, 0.5, 0.85], [0.85, 1.15, 0.9]);
  const dropletOpacity = useTransform(scrollYProgress, [0, 0.15, 0.9], [0.75, 1, 0.95]);

  const scrollToElement = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleCardSelect = (card: EditorialDeckCard) => {
    if (card.targetType === "discovery") {
      scrollToElement("discovery");
      return;
    }
    if (card.fragranceId) {
      selectVaultFragrance(card.fragranceId);
      scrollToElement("vault");
    }
  };

  const handleSignatureSelect = (id: FragranceId) => {
    selectVaultFragrance(id);
    scrollToElement("vault");
  };

  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1120;
  const animateAmbient =
    !shouldReduceMotion && isActiveInView && isTabVisible;

  return (
    <section
      ref={sectionRef}
      id="atelier"
      className="relative flex min-h-[94vh] scroll-mt-16 flex-col justify-between overflow-x-clip border-b border-[rgba(212,175,55,0.16)] bg-[#070708] pb-16 pt-5 sm:pb-20 sm:pt-7"
    >
      {/* Ambient Obsidian Spotlight & Pause-Gated Golden Bokeh */}
      <motion.div
        aria-hidden="true"
        style={{ y: shouldReduceMotion ? 0 : bokehGlowY }}
        animate={animateAmbient ? { opacity: [0.85, 1, 0.85] } : { opacity: 0.88 }}
        transition={
          animateAmbient
            ? { duration: 6, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0.3 }
        }
        className="pointer-events-none absolute inset-0 z-0 will-change-transform"
      >
        <div
          className="h-full w-full"
          style={{
            background:
              "radial-gradient(ellipse 68% 52% at 50% 48%, rgba(212,175,55,0.15) 0%, rgba(162,123,41,0.07) 44%, rgba(7,7,8,0) 76%)",
          }}
        />
        <div className="absolute left-[18%] top-[28%] h-44 w-44 rounded-full bg-[#F3E2B3]/[0.04] blur-3xl" />
        <div className="absolute right-[16%] top-[34%] h-48 w-48 rounded-full bg-[#D4AF37]/[0.05] blur-3xl" />
      </motion.div>

      {/* 1. Commanding Top Tagline Lockup (Above the Cards) */}
      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
        <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-[#D4AF37] sm:text-[11px]">
          25% EXTRAIT DE PARFUM • CRAFTED FOR INDIAN WEATHER
        </p>
        <h1
          style={{
            fontSize: "clamp(2.9rem, 5.8vw, 5.2rem)",
            lineHeight: 0.98,
          }}
          className="mt-2 font-serif font-normal tracking-tight text-[#F7F3EB]"
        >
          Essence of{" "}
          <span className="gold-gradient-text pr-1 italic">Elegance</span>
        </h1>
        <p className="mt-2.5 text-xs tracking-wide text-[#9E968A] sm:text-sm">
          Pure high-oil signatures crafted to linger up to 12 hours.
        </p>
      </div>

      {/* 2. 7-Card Stacked Deck -> Sweeping Editorial Fan (60FPS GPU Only) */}
      <motion.div
        style={{
          y: shouldReduceMotion ? 0 : deckParallaxY,
          opacity: shouldReduceMotion ? 1 : deckParallaxOpacity,
        }}
        className="relative z-20 mx-auto my-5 flex h-[310px] w-full max-w-[1380px] items-center justify-center px-4 sm:my-6 sm:h-[370px] md:h-[400px] lg:h-[420px] will-change-transform"
      >
        <div className="relative flex h-full w-full items-center justify-center">
          {cards.map((card, idx) => {
            const offset = idx - 3; // -3 .. +3
            const absOffset = Math.abs(offset);
            const isHovered = hoveredId === card.id;

            // Mobile shows central 3 cards (idx 2, 3, 4: golden-drop, couple-hero, mist-burst); tablet shows 5; desktop shows all 7
            const visibilityClass =
              absOffset === 3
                ? "hidden lg:block"
                : absOffset === 2
                  ? "hidden md:block"
                  : "block";

            const sizeClass =
              absOffset === 0
                ? "w-[170px] sm:w-[205px] md:w-[225px] lg:w-[242px] aspect-[3/4.25]"
                : absOffset === 1
                  ? "w-[136px] sm:w-[178px] md:w-[196px] lg:w-[208px] aspect-[3/4.08]"
                  : absOffset === 2
                    ? "md:w-[166px] lg:w-[184px] aspect-[3/3.95]"
                    : "lg:w-[158px] aspect-[3/3.85]";

            const fanX = isMobile
              ? offset * 90
              : isTablet
                ? offset * 140
                : offset === 0
                  ? 0
                  : offset === -1
                    ? -178
                    : offset === 1
                      ? 178
                      : offset === -2
                        ? -338
                        : offset === 2
                          ? 338
                          : offset * 162; // +/- 486px on ±3

            const fanY =
              absOffset === 0
                ? -6
                : absOffset === 1
                  ? 10
                  : absOffset === 2
                    ? 26
                    : 44;

            const fanRotate = isMobile ? offset * 6 : offset * 3.1;
            const baseZ = 30 - absOffset * 10;
            const settledOpacity = absOffset === 3 ? 0.72 : 1;

            return (
              <motion.button
                key={card.id}
                type="button"
                onClick={() => handleCardSelect(card)}
                onMouseEnter={() => setHoveredId(card.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(card.id)}
                onBlur={() => setHoveredId(null)}
                aria-label={`Explore ${card.title} — ${card.subtitle}`}
                initial={
                  shouldReduceMotion
                    ? false
                    : {
                        x: 0,
                        y: (3 - absOffset) * -2,
                        rotate: DECK_ANGLES[idx] ?? 0,
                        scale: 0.94 - absOffset * 0.02,
                        opacity: absOffset === 0 ? 1 : 0.88,
                      }
                }
                animate={
                  isFanned
                    ? {
                        x: fanX,
                        y: isHovered ? fanY - 12 : fanY,
                        rotate: isHovered ? fanRotate * 0.35 : fanRotate,
                        scale: isHovered ? 1.04 : 1,
                        opacity: isHovered ? 1 : settledOpacity,
                      }
                    : {
                        x: 0,
                        y: (3 - absOffset) * -2,
                        rotate: DECK_ANGLES[idx] ?? 0,
                        scale: 0.94 - absOffset * 0.02,
                        opacity: absOffset === 0 ? 1 : 0.88,
                      }
                }
                transition={{
                  // Retire stagger delays once fanned settles so hovers respond at 0ms
                  duration: isSettled ? 0.22 : 0.92,
                  delay: isSettled ? 0 : isFanned ? absOffset * 0.045 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ zIndex: isHovered ? 40 : baseZ }}
                className={`${visibilityClass} ${sizeClass} group absolute cursor-pointer overflow-hidden rounded-2xl border border-[rgba(212,175,55,0.34)] bg-[#0E0D0C] text-left shadow-[0_22px_50px_rgba(0,0,0,0.78)] transition-[border-color,box-shadow] duration-200 hover:border-[#F3E2B3]/85 hover:shadow-[0_26px_64px_rgba(212,175,55,0.22)] focus:outline-none will-change-transform`}
              >
                <div className="relative h-full w-full overflow-hidden">
                  <Image
                    src={card.imageSrc}
                    alt={`${card.title} campaign frame`}
                    fill
                    priority={absOffset <= 1}
                    sizes="(max-width: 768px) 170px, 245px"
                    className={`scale-[1.06] object-cover transition-transform duration-300 group-hover:scale-[1.1] ${
                      card.focusTop ? "object-top" : "object-center"
                    }`}
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070708]/92 via-transparent to-[#070708]/20"
                  />

                  {/* Crisp High-Contrast Caption */}
                  <div
                    className={`absolute inset-x-0 bottom-0 p-3 transition-all duration-200 ${
                      isHovered
                        ? "translate-y-0 opacity-100"
                        : absOffset === 0
                          ? "translate-y-0 opacity-95"
                          : "translate-y-1.5 opacity-0"
                    }`}
                  >
                    <p className="font-serif text-base leading-tight text-[#F7F3EB] sm:text-lg">
                      {card.title}
                    </p>
                    <p className="mt-0.5 text-[9px] uppercase tracking-[0.2em] text-[#D4AF37]">
                      {card.subtitle}
                    </p>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* 3. Directly Below Deck: Action Row + Clickable 6-Scent Strip */}
      <div className="relative z-20 mx-auto w-full max-w-5xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
          <button
            type="button"
            onClick={() => scrollToElement("vault")}
            className="gold-button inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em]"
          >
            <span>Explore The Vault</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => scrollToElement("discovery")}
            className="tabular-nums inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[rgba(212,175,55,0.34)] bg-[#0E0D0C]/85 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.15em] text-[#F3E2B3] transition-colors hover:border-[#D4AF37] hover:bg-[#141210]"
          >
            Try 2 Testers • ₹258
          </button>
        </div>

        {/* Clickable 6-Scent Signature Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 border-t border-[rgba(212,175,55,0.12)] pt-4">
          {FRAGRANCES.map((fragrance, idx) => (
            <React.Fragment key={fragrance.id}>
              <button
                type="button"
                onClick={() => handleSignatureSelect(fragrance.id)}
                className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#9E968A] transition-colors hover:text-[#F3E2B3] sm:text-[11px]"
              >
                {fragrance.name}
              </button>
              {idx < FRAGRANCES.length - 1 && (
                <span className="text-[10px] text-[#D4AF37]/45">•</span>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* 4. Scroll-Driven Molten-Gold Drop & Thread Bridge Into #vault */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 z-10 flex h-14 w-10 -translate-x-1/2 flex-col items-center justify-start overflow-visible"
      >
        <motion.div
          style={{
            scaleY: shouldReduceMotion ? 1 : threadScaleY,
            transformOrigin: "top center",
            background:
              "linear-gradient(180deg, rgba(243,226,179,0.75) 0%, rgba(212,175,55,0.5) 65%, transparent 100%)",
          }}
          className="h-full w-px will-change-transform"
        />

        <motion.div
          style={{
            y: shouldReduceMotion ? 22 : dropletY,
            scale: shouldReduceMotion ? 1 : dropletScale,
            opacity: shouldReduceMotion ? 0.9 : dropletOpacity,
          }}
          className="absolute top-0 flex items-center justify-center will-change-transform"
        >
          <span className="absolute h-5 w-5 rounded-full bg-[#D4AF37]/30 blur-md" />
          <span
            className="relative h-2.5 w-2 rounded-b-full rounded-t-[2px] shadow-[0_0_12px_rgba(243,213,120,0.85)]"
            style={{
              background:
                "linear-gradient(180deg, #FFF3C4 0%, #F3D578 48%, #D4AF37 100%)",
            }}
          />
        </motion.div>
      </div>
    </section>
  );
}
