"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { FRAGRANCES, FragranceId, STORE_CONFIG } from "@/config/storeConfig";
import { useStore } from "@/context/StoreContext";
import type { EditorialDeckCard } from "@/lib/resolveMedia";

interface EditorialOpeningHeroProps {
  cards: EditorialDeckCard[];
}

const DECK_ANGLES = [-3, -2, -1, 0, 1, 2, 3];

export function EditorialOpeningHero({ cards }: EditorialOpeningHeroProps) {
  const { selectVaultFragrance } = useStore();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [fanned, setFanned] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(1280);

  useEffect(() => {
    const syncWidth = () => setViewportWidth(window.innerWidth);
    syncWidth();
    window.addEventListener("resize", syncWidth, { passive: true });
    const fanTimer = window.setTimeout(() => setFanned(true), 180);
    return () => {
      window.removeEventListener("resize", syncWidth);
      window.clearTimeout(fanTimer);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const deckParallaxY = useTransform(scrollYProgress, [0, 1], [0, 68]);
  const deckParallaxOpacity = useTransform(
    scrollYProgress,
    [0, 0.78, 1],
    [1, 0.92, 0.42]
  );
  const bokehGlowY = useTransform(scrollYProgress, [0, 1], [0, -36]);
  const threadScaleY = useTransform(scrollYProgress, [0, 0.65], [0.42, 1]);

  const scrollToElement = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleCardSelect = (card: EditorialDeckCard) => {
    if (card.targetType === "discovery") {
      scrollToElement("discovery-tray");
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
  const isTablet = viewportWidth >= 768 && viewportWidth < 1100;

  return (
    <section
      ref={sectionRef}
      id="atelier"
      className="relative flex min-h-[92vh] scroll-mt-16 flex-col justify-between overflow-hidden border-b border-[rgba(212,175,55,0.16)] bg-[#070708] pb-14 pt-4 sm:pb-16 sm:pt-6"
    >
      {/* Ambient Obsidian Glow & Soft Golden Bokeh Depth */}
      <motion.div
        aria-hidden="true"
        style={{ y: bokehGlowY }}
        className="pointer-events-none absolute inset-0 z-0 will-change-transform"
      >
        <div
          className="h-full w-full"
          style={{
            background:
              "radial-gradient(ellipse 68% 54% at 50% 42%, rgba(212,175,55,0.16) 0%, rgba(162,123,41,0.08) 42%, rgba(7,7,8,0) 76%)",
          }}
        />
        <div className="absolute left-[18%] top-[24%] h-40 w-40 rounded-full bg-[#F3E2B3]/[0.05] blur-3xl" />
        <div className="absolute right-[16%] top-[30%] h-48 w-48 rounded-full bg-[#D4AF37]/[0.06] blur-3xl" />
      </motion.div>

      {/* Subtle Upper House Label */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <span className="text-[10px] font-medium uppercase tracking-[0.34em] text-[#D4AF37]">
          AROMANIA • MAISON D&apos;EXTRAIT
        </span>
        <span className="hidden text-[10px] uppercase tracking-[0.26em] text-[#9E968A] sm:inline">
          25% Oil Concentration
        </span>
      </div>

      {/* Central Staggered Deck -> Fan Out Gallery (7 Cards Desktop / 3 Cards Mobile) */}
      <motion.div
        style={{ y: deckParallaxY, opacity: deckParallaxOpacity }}
        className="relative z-20 mx-auto my-auto flex h-[340px] w-full max-w-[1380px] items-center justify-center px-4 sm:h-[400px] md:h-[430px] lg:h-[455px] will-change-transform"
      >
        <div className="relative flex h-full w-full items-center justify-center">
          {cards.map((card, idx) => {
            const offset = idx - 3; // -3 .. +3
            const absOffset = Math.abs(offset);
            const isHovered = hoveredId === card.id;

            // Mobile shows central 3 cards (idx 2, 3, 4); tablet shows 5 (idx 1..5); desktop shows all 7
            const visibilityClass =
              absOffset === 3
                ? "hidden lg:block"
                : absOffset === 2
                  ? "hidden md:block"
                  : "block";

            const sizeClass =
              absOffset === 0
                ? "w-[178px] sm:w-[216px] md:w-[238px] lg:w-[254px] aspect-[3/4.35]"
                : absOffset === 1
                  ? "w-[144px] sm:w-[186px] md:w-[205px] lg:w-[216px] aspect-[3/4.15]"
                  : absOffset === 2
                    ? "md:w-[172px] lg:w-[192px] aspect-[3/4]"
                    : "lg:w-[166px] aspect-[3/3.9]";

            const fanX = isMobile
              ? offset * 92
              : isTablet
                ? offset * 145
                : offset === 0
                  ? 0
                  : offset === -1
                    ? -182
                    : offset === 1
                      ? 182
                      : offset === -2
                        ? -348
                        : offset === 2
                          ? 348
                          : offset * 165; // +/- 495 for ±3

            const fanY =
              absOffset === 0
                ? -6
                : absOffset === 1
                  ? 10
                  : absOffset === 2
                    ? 28
                    : 46;

            const fanRotate = isMobile
              ? offset * 6.5
              : offset * 3.1;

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
                initial={{
                  x: 0,
                  y: (3 - absOffset) * -2,
                  rotate: DECK_ANGLES[idx] ?? 0,
                  scale: 0.95 - absOffset * 0.02,
                  opacity: absOffset === 0 ? 1 : 0.88,
                }}
                animate={
                  fanned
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
                        scale: 0.95 - absOffset * 0.02,
                        opacity: absOffset === 0 ? 1 : 0.88,
                      }
                }
                transition={{
                  duration: isHovered ? 0.28 : 0.92,
                  delay: fanned && !isHovered ? absOffset * 0.045 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ zIndex: isHovered ? 40 : baseZ }}
                className={`${visibilityClass} ${sizeClass} group absolute cursor-pointer overflow-hidden rounded-2xl border border-[rgba(212,175,55,0.34)] bg-[#0E0D0C] text-left shadow-[0_22px_50px_rgba(0,0,0,0.78)] transition-[border-color,box-shadow] duration-300 hover:border-[#F3E2B3]/80 hover:shadow-[0_26px_64px_rgba(212,175,55,0.2)] focus:outline-none will-change-transform`}
              >
                <div className="relative h-full w-full overflow-hidden">
                  <Image
                    src={card.imageSrc}
                    alt={`${card.title} editorial campaign`}
                    fill
                    priority={absOffset <= 1}
                    sizes="(max-width: 768px) 180px, 260px"
                    className={`scale-[1.06] object-cover transition-transform duration-500 group-hover:scale-[1.1] ${
                      card.focusTop ? "object-top" : "object-center"
                    }`}
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070708]/90 via-transparent to-[#070708]/20"
                  />

                  {/* Caption revealed cleanly on hover / focus (subtle bottom label on center card) */}
                  <div
                    className={`absolute inset-x-0 bottom-0 p-3 transition-all duration-300 ${
                      isHovered
                        ? "translate-y-0 opacity-100"
                        : absOffset === 0
                          ? "translate-y-0 opacity-90"
                          : "translate-y-2 opacity-0"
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

      {/* Bottom Split Editorial Bar + Signature Scent Strip + Liquid-Gold Scroll Bridge */}
      <div className="relative z-20 mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-5 border-t border-[rgba(212,175,55,0.16)] pt-5 md:flex-row md:items-end">
          {/* Bottom-Left Headline */}
          <div>
            <h1
              style={{
                fontSize: "clamp(2.35rem, 5vw, 4.1rem)",
                lineHeight: 0.98,
              }}
              className="font-serif font-normal tracking-tight text-[#F7F3EB]"
            >
              Essence of{" "}
              <span className="gold-gradient-text pr-1 italic">Elegance</span>
            </h1>
            <p className="mt-2 text-[11px] uppercase tracking-[0.22em] text-[#9E968A]">
              {STORE_CONFIG.brand.concentration} •{" "}
              {STORE_CONFIG.brand.climateNote}
            </p>
          </div>

          {/* Bottom-Right Copy + CTAs */}
          <div className="flex max-w-md flex-col items-start gap-3 md:items-end md:text-right">
            <p className="text-xs leading-relaxed text-[#9E968A] sm:text-[13px]">
              High-density Extrait formulations crafted to cut through humid
              Indian afternoons and linger deep into midnight.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => scrollToElement("vault")}
                className="gold-button inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.16em]"
              >
                <span>Explore The Vault</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => scrollToElement("discovery-tray")}
                className="text-xs tracking-wide text-[#F3E2B3] underline decoration-[rgba(212,175,55,0.45)] underline-offset-4 transition-colors hover:text-[#D4AF37]"
              >
                Try 2 Testers (₹258)
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Signature Scent Selector Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 border-t border-[rgba(212,175,55,0.1)] pt-4">
          {FRAGRANCES.map((fragrance, idx) => (
            <React.Fragment key={fragrance.id}>
              <button
                type="button"
                onClick={() => handleSignatureSelect(fragrance.id)}
                className="text-[10px] font-medium uppercase tracking-[0.24em] text-[#9E968A] transition-colors hover:text-[#F3E2B3] sm:text-[11px]"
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

      {/* Liquid-Gold Thread Bridge Flowing Cleanly Below Signature Strip Into Vault */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 z-10 h-10 w-px -translate-x-1/2 overflow-hidden sm:h-12"
      >
        <motion.div
          style={{
            scaleY: threadScaleY,
            transformOrigin: "top center",
            background:
              "linear-gradient(180deg, rgba(243,226,179,0.85) 0%, rgba(212,175,55,0.55) 60%, transparent 100%)",
          }}
          className="h-full w-full will-change-transform"
        />
      </div>
    </section>
  );
}