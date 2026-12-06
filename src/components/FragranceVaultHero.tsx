"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Images,
  ShoppingBag,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  BottleSize,
  FRAGRANCES,
  FragranceId,
  FragranceSKU,
  STORE_CONFIG,
} from "@/config/storeConfig";
import { useStore } from "@/context/StoreContext";
import { formatINR, getPriceAnchor } from "@/lib/pricing";
import { playSpritzSound } from "@/lib/spritzAudio";
import { LuxuryBottle } from "@/components/LuxuryBottle";
import {
  SpritzMistCanvas,
  SpritzMistCanvasHandle,
} from "@/components/SpritzMistCanvas";

function buildSpritzNoteChips(fragrance: FragranceSKU): Array<{
  tier: "Top" | "Heart" | "Base";
  label: string;
}> {
  const { top, heart, base } = fragrance.notes;
  const topLabel =
    top.includes("Mint") && top[0] !== "Mint"
      ? `${top[0]} & Mint`
      : top.slice(0, 2).join(" & ");
  const heartLabel =
    heart[0] === "Jasmine" && fragrance.id === "fresh-breeze"
      ? "White Jasmine"
      : heart[0] ?? "";
  const baseLabel =
    base.length >= 2
      ? `${base[0].replace("Cedarwood", "Cedar")} & ${base[base.length - 1]}`
      : base[0] ?? "";

  return [
    { tier: "Top", label: topLabel },
    { tier: "Heart", label: heartLabel },
    { tier: "Base", label: baseLabel },
  ];
}

export function FragranceVaultHero() {
  const {
    addToBagWithFlight,
    activeVaultIndex: activeIndex,
    setActiveVaultIndex: setActiveIndex,
  } = useStore();

  const [selectedSize, setSelectedSize] = useState<BottleSize>("50ml");
  const [notesOpenFor, setNotesOpenFor] = useState<FragranceId | null>(null);
  const [hasSpritzed, setHasSpritzed] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const [spritzState, setSpritzState] = useState<{
    cycleId: number;
    fragranceId: FragranceId;
  } | null>(null);
  const [vaultNearViewport, setVaultNearViewport] = useState(false);

  const vaultSectionRef = useRef<HTMLElement | null>(null);
  const prefetchedBottlesRef = useRef<Set<string>>(new Set());
  const addButtonRef = useRef<HTMLButtonElement | null>(null);
  const activeBottleStageRef = useRef<HTMLDivElement | null>(null);
  const mistCanvasRef = useRef<SpritzMistCanvasHandle | null>(null);
  const activeNozzleRef = useRef<HTMLSpanElement | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const spritzCycleRef = useRef(0);
  const spritzClearTimerRef = useRef<number | null>(null);

  const activeFragrance = FRAGRANCES[activeIndex];
  const wordmark = activeFragrance.heroWordmark;
  const activePriceAnchor = getPriceAnchor(selectedSize);
  const activePrice = activePriceAnchor.price;
  const activeSpritzBurst =
    spritzState && spritzState.fragranceId === activeFragrance.id
      ? spritzState
      : null;
  const noteChips = activeSpritzBurst
    ? buildSpritzNoteChips(activeFragrance)
    : [];
  const inspectedFragrance = notesOpenFor
    ? FRAGRANCES.find((f) => f.id === notesOpenFor) ?? null
    : null;

  const prefetchBottleImage = (src: string) => {
    if (typeof window === "undefined") return;
    if (prefetchedBottlesRef.current.has(src)) return;
    prefetchedBottlesRef.current.add(src);
    const img = new window.Image();
    img.decoding = "async";
    img.src = src;
  };

  useEffect(() => {
    const el = vaultSectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const timer = window.setTimeout(() => setVaultNearViewport(true), 0);
      return () => window.clearTimeout(timer);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVaultNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px", threshold: 0.01 }
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!vaultNearViewport) return;

    let cancelled = false;
    const idleRun = () => {
      if (cancelled) return;
      for (const sku of FRAGRANCES) {
        if (sku.id === activeFragrance.id) continue;
        prefetchBottleImage(sku.heroImage);
      }
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(idleRun, { timeout: 1200 });
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(id);
      };
    }

    const timer = window.setTimeout(idleRun, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [vaultNearViewport, activeFragrance.id]);

  useEffect(() => {
    return () => {
      if (spritzClearTimerRef.current !== null) {
        window.clearTimeout(spritzClearTimerRef.current);
      }
    };
  }, []);

  const clearSpritzEffects = () => {
    if (spritzClearTimerRef.current !== null) {
      window.clearTimeout(spritzClearTimerRef.current);
      spritzClearTimerRef.current = null;
    }
    setSpritzState(null);
  };

  const triggerSpritz = (fragrance: FragranceSKU) => {
    setHasSpritzed(true);
    playSpritzSound(soundMuted);

    const canvasRect = mistCanvasRef.current?.getCanvasRect();
    const nozzleRect = activeNozzleRef.current?.getBoundingClientRect();
    if (canvasRect) {
      const originX = nozzleRect
        ? nozzleRect.left + nozzleRect.width / 2 - canvasRect.left
        : canvasRect.width / 2;
      const originY = nozzleRect
        ? nozzleRect.top - canvasRect.top
        : canvasRect.height * 0.42;
      mistCanvasRef.current?.triggerBurst(
        originX,
        originY,
        fragrance.mistColors
      );
    }

    spritzCycleRef.current += 1;
    const cycleId = spritzCycleRef.current;
    setSpritzState({ cycleId, fragranceId: fragrance.id });

    if (spritzClearTimerRef.current !== null) {
      window.clearTimeout(spritzClearTimerRef.current);
    }
    spritzClearTimerRef.current = window.setTimeout(() => {
      if (spritzCycleRef.current === cycleId) {
        setSpritzState(null);
        spritzClearTimerRef.current = null;
      }
    }, 3200);
  };

  const stepIndex = (delta: number) => {
    setNotesOpenFor(null);
    clearSpritzEffects();
    setActiveIndex(
      (prev) => (prev + delta + FRAGRANCES.length) % FRAGRANCES.length
    );
  };

  const handleSelectBottle = (idx: number) => {
    if (idx === activeIndex) {
      setNotesOpenFor((prev) =>
        prev === FRAGRANCES[idx].id ? null : FRAGRANCES[idx].id
      );
      return;
    }
    setNotesOpenFor(null);
    clearSpritzEffects();
    setActiveIndex(idx);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return;
    const dx = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(dx) > 42) {
      stepIndex(dx < 0 ? 1 : -1);
    }
  };

  return (
    <section
      ref={vaultSectionRef}
      id="vault"
      className="relative scroll-mt-24 overflow-x-clip border-b border-[rgba(212,175,55,0.16)] bg-[#070708] pb-8 pt-6 sm:pb-11 sm:pt-8"
    >
      {/* Ambient Spotlight & Obsidian Veining Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 64% 52% at 50% 50%, ${activeFragrance.spotlightGlow} 0%, rgba(14,13,12,0.5) 48%, #070708 100%)`,
        }}
      />
      {/* Synced 1.6s Ambient Room Aura Bloom on Spritz */}
      <AnimatePresence>
        {activeSpritzBurst && (
          <motion.div
            key={`aura-${activeSpritzBurst.cycleId}`}
            aria-hidden="true"
            initial={{ opacity: 0.14, scale: 0.88 }}
            animate={{ opacity: [0.18, 0.92, 0], scale: [0.88, 1.12, 1.24] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `radial-gradient(ellipse 72% 58% at 50% 46%, ${activeFragrance.mistColors.auraRgba} 0%, ${activeFragrance.spotlightGlow} 42%, transparent 76%)`,
            }}
            className="pointer-events-none absolute inset-0 z-0 will-change-transform"
          />
        )}
      </AnimatePresence>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(125deg, rgba(243,226,179,0.3) 0px, transparent 1px, transparent 90px)",
        }}
      />

      {/* Full-Hero 60FPS Volumetric Mist & Shockwave Canvas (Anchored to Active Nozzle) */}
      <SpritzMistCanvas ref={mistCanvasRef} />

      {/* Full-Width Vault Header */}
      <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6">
        <p className="text-[10px] font-medium uppercase tracking-[0.34em] text-[#D4AF37] sm:text-[11px]">
          AROMANIA • 25% EXTRAIT DE PARFUM
        </p>
        <h2
          style={{ fontSize: "clamp(2.5rem, 5.2vw, 4.4rem)", lineHeight: 1.02 }}
          className="mt-2 font-serif font-normal tracking-tight text-[#F7F3EB]"
        >
          The Fragrance{" "}
          <span className="gold-gradient-text italic pr-1">Vault</span>
        </h2>
        <p className="mt-2.5 text-xs tracking-wide text-[#9E968A] sm:text-sm">
          Luxury scent DNA • Built for Indian weather.
        </p>
      </div>

      {/* Interactive Stage Wrapper (Text Behind Bottle Lives Outside Narrow Carousel Clip) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className="relative z-20 mt-4 touch-pan-y select-none sm:mt-5"
      >
        {/* Z-15 Split Two-Word Framing (Left Word | 340px Center Bottle Spacer | Right Word) */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-1/2 z-[15] hidden -translate-y-[46%] grid-cols-[1fr_340px_1fr] items-center max-w-[1360px] mx-auto px-20 md:grid"
        >
          {/* Left Column — Right-Aligned Up to Active Bottle Left Edge */}
          <div
            style={{ opacity: wordmark.opacity }}
            className="min-w-0 pr-7 text-right lg:pr-10"
          >
            <AnimatePresence mode="wait">
              <motion.p
                key={`left-${activeFragrance.id}`}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{
                  duration: 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative inline-block will-change-transform"
              >
                <span
                  style={
                    {
                      "--word-size": wordmark.leftSize,
                      letterSpacing: wordmark.leftTracking,
                      fontWeight: wordmark.leftWeight ?? 400,
                      backgroundImage: wordmark.gradient,
                      WebkitBackgroundClip: "text",
                      backgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      color: "transparent",
                      filter: wordmark.glowShadow,
                    } as React.CSSProperties
                  }
                  className="inline-block whitespace-nowrap px-0.5 font-serif uppercase leading-none text-[clamp(1.35rem,2.6vw,2.3rem)] lg:text-[length:var(--word-size)]"
                >
                  {wordmark.wordLeft}
                </span>
                <AnimatePresence>
                  {activeSpritzBurst && (
                    <motion.span
                      key={`sheen-l-${activeSpritzBurst.cycleId}`}
                      aria-hidden="true"
                      initial={{
                        backgroundPosition: "0% 0%",
                        opacity: 0.92,
                      }}
                      animate={{
                        backgroundPosition: "100% 0%",
                        opacity: 0,
                      }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: 1.5,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={
                        {
                          "--word-size": wordmark.leftSize,
                          letterSpacing: wordmark.leftTracking,
                          fontWeight: wordmark.leftWeight ?? 400,
                          backgroundImage: `linear-gradient(112deg, transparent 0%, transparent 40%, rgba(255,255,255,0.95) 49%, ${wordmark.accentHex} 54%, transparent 63%, transparent 100%)`,
                          backgroundSize: "240% 100%",
                          backgroundRepeat: "no-repeat",
                          WebkitBackgroundClip: "text",
                          backgroundClip: "text",
                          WebkitTextFillColor: "transparent",
                          color: "transparent",
                        } as React.CSSProperties
                      }
                      className="pointer-events-none absolute inset-0 inline-block whitespace-nowrap px-0.5 font-serif uppercase leading-none text-[clamp(1.35rem,2.6vw,2.3rem)] lg:text-[length:var(--word-size)]"
                    >
                      {wordmark.wordLeft}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.p>
            </AnimatePresence>
          </div>

          {/* Center Column — Empty Spacer Matching Active Bottle Width */}
          <div className="h-1 w-[340px]" />

          {/* Right Column — Left-Aligned From Active Bottle Right Edge */}
          <div
            style={{ opacity: wordmark.opacity }}
            className="min-w-0 pl-7 text-left lg:pl-10"
          >
            <AnimatePresence mode="wait">
              <motion.p
                key={`right-${activeFragrance.id}`}
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{
                  duration: 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative inline-block will-change-transform"
              >
                <span
                  style={
                    {
                      "--word-size": wordmark.rightSize,
                      letterSpacing: wordmark.rightTracking,
                      fontWeight: wordmark.rightWeight ?? 400,
                      backgroundImage: wordmark.gradient,
                      WebkitBackgroundClip: "text",
                      backgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      color: "transparent",
                      filter: wordmark.glowShadow,
                    } as React.CSSProperties
                  }
                  className={`inline-block whitespace-nowrap pr-2 font-serif uppercase leading-none text-[clamp(1.35rem,2.6vw,2.3rem)] lg:text-[length:var(--word-size)] ${
                    wordmark.rightItalic ? "italic" : ""
                  }`}
                >
                  {wordmark.wordRight}
                </span>
                <AnimatePresence>
                  {activeSpritzBurst && (
                    <motion.span
                      key={`sheen-r-${activeSpritzBurst.cycleId}`}
                      aria-hidden="true"
                      initial={{
                        backgroundPosition: "100% 0%",
                        opacity: 0.92,
                      }}
                      animate={{
                        backgroundPosition: "0% 0%",
                        opacity: 0,
                      }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: 1.5,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={
                        {
                          "--word-size": wordmark.rightSize,
                          letterSpacing: wordmark.rightTracking,
                          fontWeight: wordmark.rightWeight ?? 400,
                          backgroundImage: `linear-gradient(112deg, transparent 0%, transparent 40%, rgba(255,255,255,0.95) 49%, ${wordmark.accentHex} 54%, transparent 63%, transparent 100%)`,
                          backgroundSize: "240% 100%",
                          backgroundRepeat: "no-repeat",
                          WebkitBackgroundClip: "text",
                          backgroundClip: "text",
                          WebkitTextFillColor: "transparent",
                          color: "transparent",
                        } as React.CSSProperties
                      }
                      className={`pointer-events-none absolute inset-0 inline-block whitespace-nowrap pr-2 font-serif uppercase leading-none text-[clamp(1.35rem,2.6vw,2.3rem)] lg:text-[length:var(--word-size)] ${
                        wordmark.rightItalic ? "italic" : ""
                      }`}
                    >
                      {wordmark.wordRight}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        {/* Carousel Track & Controls (max-w-[1360px] aligns arrows safely outside px-20 wordmark bounds) */}
        <div className="relative mx-auto max-w-[1360px] px-4 sm:px-6">
          <button
            type="button"
            onClick={() => stepIndex(-1)}
            aria-label="Previous fragrance"
            className="absolute left-2 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.28)] bg-[#0E0D0C]/85 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37] sm:left-4"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => stepIndex(1)}
            aria-label="Next fragrance"
            className="absolute right-2 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.28)] bg-[#0E0D0C]/85 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37] sm:right-4"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {/* 3D Perspective Shelf Stage — overflow-x-clip + overflow-y-visible keeps Spritz Cone unclipped */}
          <div className="relative mx-auto flex h-[370px] max-w-6xl items-end justify-center overflow-x-clip overflow-y-visible pb-6 pt-10 md:h-[455px] md:pt-12">
            {FRAGRANCES.map((fragrance, idx) => {
              let offset = idx - activeIndex;
              if (offset > FRAGRANCES.length / 2) offset -= FRAGRANCES.length;
              if (offset < -FRAGRANCES.length / 2) offset += FRAGRANCES.length;

              const isFocused = offset === 0;
              const absOffset = Math.abs(offset);
              const translateXPercent = offset * 105;

              return (
                <div
                  key={fragrance.id}
                  ref={isFocused ? activeBottleStageRef : undefined}
                  onMouseEnter={() => prefetchBottleImage(fragrance.heroImage)}
                  onFocus={() => prefetchBottleImage(fragrance.heroImage)}
                  style={{
                    transform: `translate3d(${translateXPercent}%, 0, 0) scale(${
                      isFocused ? 1.1 : absOffset === 1 ? 0.74 : 0.6
                    })`,
                    transformOrigin: "bottom center",
                    opacity: isFocused ? 1 : absOffset === 1 ? 0.28 : 0.14,
                    filter: isFocused ? "blur(0px)" : "blur(7px)",
                    zIndex: isFocused ? 20 : 6 - absOffset,
                    transition:
                      "transform 500ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease, filter 420ms ease",
                  }}
                  className="absolute bottom-7 flex flex-col items-center overflow-visible will-change-transform"
                >
                  {/* Warm Champagne Spotlight Halo Behind Active Bottle */}
                  {isFocused && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-x-14 -inset-y-8 -z-10 rounded-full blur-3xl"
                      style={{
                        background: `radial-gradient(circle, ${fragrance.spotlightGlow} 0%, transparent 70%)`,
                      }}
                    />
                  )}

                  <LuxuryBottle
                    fragrance={fragrance}
                    isActive={isFocused}
                    loading={isFocused && vaultNearViewport ? "eager" : "lazy"}
                    decoding={isFocused ? "sync" : "async"}
                    spritzBurstId={
                      spritzState?.fragranceId === fragrance.id
                        ? spritzState.cycleId
                        : 0
                    }
                    showCapCue={!hasSpritzed}
                    nozzleRef={isFocused ? activeNozzleRef : undefined}
                    onCapClick={(e) => {
                      e.stopPropagation();
                      if (!isFocused) {
                        handleSelectBottle(idx);
                        return;
                      }
                      triggerSpritz(fragrance);
                    }}
                    onBodyClick={() => handleSelectBottle(idx)}
                  />
                </div>
              );
            })}

            {/* 3 Staggered Frosted Dark-Glass Scent Note Chips in Upper Flank Negative Space (Replace Cleanly Per Cycle) */}
            <AnimatePresence mode="wait">
              {activeSpritzBurst && (
                <div
                  key={`chips-cycle-${activeSpritzBurst.cycleId}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30"
                >
                  {noteChips.map((chip, idx) => {
                    const slotClass =
                      idx === 0
                        ? "left-3 top-[66px] md:left-auto md:right-[calc(50%+178px)] md:top-[76px]"
                        : idx === 1
                          ? "right-3 top-[96px] md:right-auto md:left-[calc(50%+178px)] md:top-[84px]"
                          : "left-3 top-[134px] md:left-auto md:right-[calc(50%+192px)] md:top-[128px]";
                    const driftX = idx === 1 ? 14 : -14;

                    return (
                      <div
                        key={chip.tier}
                        className={`pointer-events-none absolute max-w-[calc(100vw-2rem)] sm:max-w-none ${slotClass}`}
                      >
                        <motion.div
                          initial={{ opacity: 0, x: 0, y: 8, scale: 0.94 }}
                          animate={{
                            opacity: [0, 1, 1, 0],
                            x: [0, driftX * 0.65, driftX, driftX * 1.15],
                            y: [0, -18, -30, -36],
                            scale: 1,
                          }}
                          transition={{
                            duration: 2.85,
                            delay: idx * 0.12,
                            times: [0, 0.1, 0.9, 1],
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="flex items-center gap-1.5 rounded-full border border-[rgba(212,175,55,0.28)] bg-[#0E0D0C]/88 px-2.5 py-1 shadow-[0_12px_30px_rgba(0,0,0,0.72)] backdrop-blur-md will-change-transform sm:px-3"
                        >
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                activeFragrance.mistColors.primary,
                            }}
                          />
                          <span className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">
                            {chip.tier}
                          </span>
                          <span className="whitespace-nowrap text-[10.5px] font-medium text-[#F7F3EB] sm:text-[11px]">
                            {chip.label}
                          </span>
                        </motion.div>
                      </div>
                    );
                  })}
                </div>
              )}
            </AnimatePresence>

            {/* Self-Contained Olfactory Pyramid Overlay Card */}
            <AnimatePresence>
              {inspectedFragrance && (
                <motion.div
                  key={inspectedFragrance.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.24, ease: "easeOut" }}
                  className="absolute inset-x-3 top-2 z-40 mx-auto max-h-[345px] max-w-xl overflow-y-auto rounded-2xl border border-[rgba(212,175,55,0.38)] bg-[#0E0D0C]/96 p-5 shadow-[0_28px_75px_rgba(0,0,0,0.92)] backdrop-blur-2xl md:max-h-[425px] sm:p-6"
                >
                  <div className="flex items-start justify-between gap-4 border-b border-[rgba(212,175,55,0.16)] pb-3.5">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.26em] text-[#D4AF37]">
                        {inspectedFragrance.badge} • {inspectedFragrance.family}
                      </p>
                      <h2 className="mt-0.5 font-serif text-2xl text-[#F7F3EB] sm:text-3xl">
                        {inspectedFragrance.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotesOpenFor(null)}
                      aria-label="Close olfactory pyramid"
                      className="rounded-full border border-[rgba(212,175,55,0.22)] p-2 text-[#9E968A] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[#F3E2B3]">
                      <span className="rounded-full border border-[rgba(212,175,55,0.24)] bg-[#141210] px-2.5 py-1">
                        {STORE_CONFIG.brand.concentration}
                      </span>
                      <span className="rounded-full border border-[rgba(212,175,55,0.24)] bg-[#141210] px-2.5 py-1">
                        {inspectedFragrance.longevity}
                      </span>
                    </div>

                    <Link
                      href={`/product/${inspectedFragrance.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(212,175,55,0.34)] bg-[#141210] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#F3E2B3] transition-colors hover:border-[#D4AF37]"
                    >
                      <Clock className="h-3 w-3 text-[#D4AF37]" />
                      Explore Fragrance
                    </Link>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#9E968A]">
                    {inspectedFragrance.story}
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[rgba(212,175,55,0.14)] pt-3.5 sm:grid-cols-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
                        Top Notes
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#F7F3EB]">
                        {inspectedFragrance.notes.top.join(", ")}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
                        Heart Notes
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#F7F3EB]">
                        {inspectedFragrance.notes.heart.join(", ")}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">
                        Base Notes
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#F7F3EB]">
                        {inspectedFragrance.notes.base.join(", ")}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Dark Obsidian Marble Shelf Ledge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 bottom-0 h-5 rounded-full border-t border-[rgba(212,175,55,0.3)] bg-gradient-to-b from-[#1A1714] via-[#0B0A09] to-[#070708] shadow-[0_-8px_28px_rgba(212,175,55,0.08)]"
            />
          </div>
        </div>
      </div>

      {/* Whisper-Subtle Interactive Cue Line & Audio Toggle */}
      <div className="relative z-20 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-center text-[11px] tracking-[0.12em] text-[#9E968A]">
          <span>Tap cap to spritz • Tap bottle for scent notes</span>
          <button
            type="button"
            onClick={() => setSoundMuted((prev) => !prev)}
            aria-label={soundMuted ? "Unmute spritz audio" : "Mute spritz audio"}
            title={soundMuted ? "Unmute spritz audio" : "Mute spritz audio"}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[rgba(212,175,55,0.26)] bg-[#0E0D0C]/85 text-[#D4AF37] transition-colors hover:border-[#D4AF37] hover:text-[#F3E2B3] sm:h-7 sm:w-7"
          >
            {soundMuted ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Sleek Compact Frosted-Obsidian Floating Pill Control Dock */}
        <div className="mx-auto mt-4 flex max-w-[840px] flex-col items-center gap-3">
          <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-[rgba(212,175,55,0.24)] bg-[#0E0D0C]/88 px-4 py-2.5 shadow-[0_18px_45px_rgba(0,0,0,0.75)] backdrop-blur-xl md:flex-nowrap md:rounded-full md:px-5">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 md:gap-x-3">
              <Link
                href={`/product/${activeFragrance.id}`}
                className="font-serif text-xl text-[#F7F3EB] transition-colors hover:text-[#F3E2B3] sm:text-2xl"
              >
                {activeFragrance.name}
              </Link>
              <span className="hidden text-[#D4AF37]/40 md:inline">•</span>
              <div className="tabular-nums flex items-baseline gap-2 whitespace-nowrap">
                <span className="text-xs text-[#9E968A] line-through">
                  {formatINR(activePriceAnchor.mrp)}
                </span>
                <span className="font-serif text-xl font-medium text-[#F3E2B3]">
                  {formatINR(activePrice)}
                </span>
                <span className="rounded-full border border-[rgba(212,175,55,0.36)] bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#F3E2B3]">
                  {activePriceAnchor.discountBadge}
                </span>
              </div>
            </div>

            <div className="flex w-full items-center justify-between gap-2.5 md:w-auto md:justify-end">
              <div
                role="group"
                aria-label="Select bottle size"
                className="inline-flex rounded-full border border-[rgba(212,175,55,0.24)] bg-[#070708] p-0.5"
              >
                {(["50ml", "10ml"] as BottleSize[]).map((sizeOption) => {
                  const active = selectedSize === sizeOption;
                  return (
                    <button
                      key={sizeOption}
                      type="button"
                      onClick={() => setSelectedSize(sizeOption)}
                      className={`tabular-nums min-h-[34px] rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? "bg-[#D4AF37] text-[#070708]"
                          : "text-[#9E968A] hover:text-[#F7F3EB]"
                      }`}
                    >
                      {sizeOption}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/product/${activeFragrance.id}`}
                  aria-label={`View full details for ${activeFragrance.name}`}
                  title={activeFragrance.name}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(212,175,55,0.28)] bg-[#141210] text-[#F3E2B3] transition-colors hover:border-[#D4AF37] sm:h-10 sm:w-10"
                >
                  <Images className="h-3.5 w-3.5" />
                </Link>

                <button
                  ref={addButtonRef}
                  type="button"
                  onClick={() =>
                    addToBagWithFlight({
                      item: {
                        kind: "single",
                        id: activeFragrance.id,
                        size: selectedSize,
                      },
                      scentLabel: activeFragrance.name,
                      sizeLabel: selectedSize,
                      imageSrc:
                        selectedSize === "10ml"
                          ? STORE_CONFIG.assets.testersBanner
                          : activeFragrance.heroImage,
                      accentColor: activeFragrance.liquidTopColor,
                      sourceEl:
                        activeBottleStageRef.current ?? addButtonRef.current,
                    })
                  }
                  className="gold-button inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full px-5 text-[11px] font-semibold uppercase tracking-[0.16em] sm:h-10 sm:min-h-[40px]"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  ADD TO BAG
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {FRAGRANCES.map((f, idx) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setNotesOpenFor(null);
                  clearSpritzEffects();
                  setActiveIndex(idx);
                }}
                aria-label={`Focus ${f.name}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === activeIndex
                    ? "w-6 bg-[#D4AF37]"
                    : "w-1.5 bg-[rgba(212,175,55,0.28)] hover:bg-[#D4AF37]/60"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
