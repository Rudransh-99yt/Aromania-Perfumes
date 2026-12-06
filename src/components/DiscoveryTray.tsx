"use client";

import React, { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Plus, RotateCcw, ShoppingBag, X } from "lucide-react";
import {
  FRAGRANCE_MAP,
  FRAGRANCES,
  FragranceId,
  STORE_CONFIG,
  TRAY_PACK_SPECS,
  TrayPackSize,
} from "@/config/storeConfig";
import { useStore } from "@/context/StoreContext";
import { formatINR, getPriceAnchor } from "@/lib/pricing";
import { TesterVial10ml } from "@/components/TesterVial10ml";

const TRAY_PACK_ORDER: TrayPackSize[] = ["duo", "trio", "vault6"];

const BESTSELLER_ORDER: FragranceId[] = [
  "white-oud",
  "vanilla-coffee",
  "black-aura",
  "silky-smooth",
  "floral-bloom",
  "fresh-breeze",
];

const DAY_NIGHT_ORDER: FragranceId[] = [
  "fresh-breeze",
  "black-aura",
  "floral-bloom",
  "vanilla-coffee",
  "white-oud",
  "silky-smooth",
];

const TRAY_COPY: Record<
  TrayPackSize,
  {
    eyebrow: string;
    subtitle: string;
    readyPill: string;
    readyHeading: string;
    creditNote: string;
    ctaVerb: string;
  }
> = {
  duo: {
    eyebrow: "Risk-Free Trial • 100% Cashback",
    subtitle:
      "Select two 10ml testers for ₹258, including a ₹258 voucher toward any 50ml bottle (pay ₹91).",
    readyPill: "Duo Ready • 100% Cashback",
    readyHeading: "2-Vial Duo Ready • ₹258 Cashback",
    creditNote: "100% redeemable against any 50ml bottle",
    ctaVerb: "ADD DUO",
  },
  trio: {
    eyebrow: "3-Vial Trio • Save ₹18 + ₹258 Credit",
    subtitle:
      "Select three 10ml testers for ₹369. Saves ₹18 plus includes a ₹258 credit toward any 50ml bottle.",
    readyPill: "Trio Ready • ₹258 Bottle Credit",
    readyHeading: "3-Vial Trio Ready • ₹258 Bottle Credit",
    creditNote: "Save ₹18 + ₹258 credit on any 50ml bottle",
    ctaVerb: "ADD TRIO",
  },
  vault6: {
    eyebrow: "All 6 Scents • Save ₹125 + ₹258 Credit",
    subtitle:
      "Experience all six 10ml Extraits for ₹649. Saves ₹125 plus includes a ₹258 credit toward a 50ml bottle.",
    readyPill: "All 6 Ready • ₹258 Bottle Credit",
    readyHeading: "All 6 Vault Ready • ₹258 Bottle Credit",
    creditNote: "Save ₹125 + ₹258 credit on any 50ml bottle",
    ctaVerb: "ADD ALL 6",
  },
};

function describeTrayMood(selectedIds: FragranceId[]): string {
  if (selectedIds.length < 2) return "";
  if (new Set(selectedIds).size === 6) {
    return "Daytime citrus to midnight oud";
  }

  let hasDayFresh = false;
  let hasEveningBold = false;
  let hasWarmSweet = false;
  let hasSoftFloral = false;

  for (const id of selectedIds) {
    const sku = FRAGRANCE_MAP[id];
    if (!sku) continue;
    if (sku.vibes.includes("crisp-citrus")) hasDayFresh = true;
    if (sku.vibes.includes("woody-bold")) hasEveningBold = true;
    if (sku.vibes.includes("warm-sweet")) hasWarmSweet = true;
    if (sku.vibes.includes("soft-floral")) hasSoftFloral = true;
  }

  if (hasDayFresh && (hasEveningBold || hasWarmSweet)) {
    return "Crisp citrus & warm woods";
  }
  if (hasSoftFloral && (hasEveningBold || hasWarmSweet)) {
    return "Luminous petals & velvet spice";
  }
  if (hasWarmSweet && hasEveningBold) {
    return "Spiced oud & roasted vanilla";
  }
  if (hasDayFresh && hasSoftFloral) {
    return "Airy citrus & Damask rose";
  }
  if (hasWarmSweet) {
    return "Saffron, coffee & golden amber";
  }
  if (hasEveningBold) {
    return "Smoked woods & warm amber";
  }
  return "Balanced day-to-night pairing";
}

export function DiscoveryTray() {
  const { addToBagWithFlight, activeAvailableVoucher, isHydrated } =
    useStore();

  const [packSize, setPackSize] = useState<TrayPackSize>("duo");
  const [slots, setSlots] = useState<Array<FragranceId | null>>([null, null]);
  const [targetedSlot, setTargetedSlot] = useState<number>(0);
  const [swapFlashSlot, setSwapFlashSlot] = useState<number | null>(null);
  const [cascadeSeed, setCascadeSeed] = useState<number>(0);
  const [isStaggered, setIsStaggered] = useState<boolean>(false);
  const [unlockSweepTick, setUnlockSweepTick] = useState<number>(0);

  const trayGridRef = useRef<HTMLDivElement | null>(null);
  const addTrayBtnRef = useRef<HTMLButtonElement | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  const packSpec = TRAY_PACK_SPECS[packSize];
  const copy = TRAY_COPY[packSize];
  const slotCount = packSpec.slotCount;
  const filledCount = slots.filter(Boolean).length;
  const isComplete = filledCount === slotCount && slots.length === slotCount;

  const selectedIds = useMemo(
    () => slots.filter((id): id is FragranceId => id !== null),
    [slots]
  );

  const moodSummary = useMemo(
    () => describeTrayMood(selectedIds),
    [selectedIds]
  );

  const triggerUnlockSweepIfNewlyReady = (
    nextSlots: Array<FragranceId | null>,
    prevComplete: boolean
  ) => {
    const nextReady = nextSlots.length > 0 && nextSlots.every(Boolean);
    if (nextReady && !prevComplete) {
      setUnlockSweepTick((t) => t + 1);
    }
  };

  const triggerSwapFlash = (slotIdx: number) => {
    setSwapFlashSlot(slotIdx);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setSwapFlashSlot(null);
    }, 450);
  };

  const handlePackSizeChange = (nextSize: TrayPackSize) => {
    if (nextSize === packSize) return;
    const nextSpec = TRAY_PACK_SPECS[nextSize];
    setPackSize(nextSize);

    if (nextSize === "vault6") {
      const allSix = FRAGRANCES.map((f) => f.id);
      setIsStaggered(true);
      setCascadeSeed((s) => s + 1);
      setSlots(allSix);
      setTargetedSlot(0);
      triggerUnlockSweepIfNewlyReady(allSix, isComplete);
      return;
    }

    setIsStaggered(false);
    const nextSlots: Array<FragranceId | null> = Array.from(
      { length: nextSpec.slotCount },
      (_, i) => slots[i] ?? null
    );
    const firstEmpty = nextSlots.findIndex((s) => s === null);
    setSlots(nextSlots);
    setTargetedSlot(firstEmpty >= 0 ? firstEmpty : 0);
    triggerUnlockSweepIfNewlyReady(nextSlots, isComplete);
  };

  const handlePickScent = (id: FragranceId) => {
    setIsStaggered(false);
    const firstEmpty = slots.findIndex((s) => s === null);

    let insertIndex = firstEmpty;
    if (insertIndex === -1) {
      insertIndex =
        targetedSlot >= 0 && targetedSlot < slotCount ? targetedSlot : 0;
      triggerSwapFlash(insertIndex);
    }

    const nextSlots = [...slots];
    nextSlots[insertIndex] = id;
    setSlots(nextSlots);
    triggerUnlockSweepIfNewlyReady(nextSlots, isComplete);

    const nextEmptyAfter = nextSlots.findIndex((s) => s === null);
    if (nextEmptyAfter !== -1) {
      setTargetedSlot(nextEmptyAfter);
    } else {
      setTargetedSlot((insertIndex + 1) % slotCount);
    }
  };

  const clearSlot = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setIsStaggered(false);
    setSlots((prev) => prev.map((val, i) => (i === idx ? null : val)));
    setTargetedSlot(idx);
  };

  const applyPreset = (mode: "bestsellers" | "day-night" | "surprise") => {
    setIsStaggered(true);
    setCascadeSeed((s) => s + 1);

    let orderedIds: FragranceId[];
    if (mode === "bestsellers") {
      orderedIds = BESTSELLER_ORDER.slice(0, slotCount);
    } else if (mode === "day-night") {
      orderedIds = DAY_NIGHT_ORDER.slice(0, slotCount);
    } else {
      const pool = FRAGRANCES.map((f) => f.id);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      orderedIds = pool.slice(0, slotCount);
    }

    setSlots(orderedIds);
    setTargetedSlot(0);
    triggerUnlockSweepIfNewlyReady(orderedIds, isComplete);
  };

  const activeHighlightSlot =
    slots.findIndex((s) => s === null) !== -1
      ? slots.findIndex((s) => s === null)
      : targetedSlot;

  const isCompactSix = packSize === "vault6";

  return (
    <section
      id="discovery"
      className="relative scroll-mt-24 border-b border-[rgba(212,175,55,0.16)] bg-[#070708] py-16 md:py-24"
    >
      <span
        id="discovery-tray"
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-0"
      />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left: Obsidian-Blended Real 10ml Tester Preview */}
          <div className="relative mx-auto w-full max-w-sm lg:col-span-5">
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-6 -z-0 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.28)_0%,rgba(243,226,179,0.08)_46%,transparent_74%)] blur-2xl transition-opacity duration-700 ${
                isComplete ? "opacity-100" : "opacity-0"
              }`}
            />

            <div className="relative aspect-[464/512] w-full overflow-hidden rounded-3xl bg-[#070708]">
              <Image
                src={STORE_CONFIG.assets.testersBanner}
                alt="AROMANIA 10ml Extrait discovery spray vials"
                fill
                loading="lazy"
                decoding="async"
                sizes="(max-width: 1024px) 384px, 420px"
                className={`scale-[1.03] object-cover transition-all duration-700 [mask-image:radial-gradient(ellipse_at_center,black_54%,transparent_98%)] ${
                  isComplete
                    ? "brightness-100 contrast-105 saturate-[1.06]"
                    : "brightness-[0.82] contrast-[1.02]"
                }`}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070708] via-transparent to-[#070708]/55"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070708]/60 via-transparent to-[#070708]/60"
              />

              {/* Live Tray Status Pill */}
              <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
                <div
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] backdrop-blur-md transition-all duration-500 ${
                    isComplete
                      ? "border-[rgba(212,175,55,0.58)] bg-[#1A150B]/92 text-[#F3E2B3] shadow-[0_8px_28px_rgba(212,175,55,0.22)]"
                      : "border-[rgba(212,175,55,0.22)] bg-[#0E0D0C]/85 text-[#9E968A]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-colors duration-500 ${
                      isComplete ? "bg-[#D4AF37]" : "bg-[#9E968A]/50"
                    }`}
                  />
                  <span className="tabular-nums">
                    {isComplete
                      ? copy.readyPill
                      : `${filledCount} / ${slotCount} Vials Selected`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Header & Interactive Tray */}
          <div className="min-w-0 lg:col-span-7">
            <div className="text-center lg:text-left">
              <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-[#D4AF37]">
                {copy.eyebrow}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-normal text-[#F7F3EB] sm:text-5xl">
                Personal{" "}
                <span className="italic text-[#F3E2B3]">Discovery Tray</span>
              </h2>
              <p className="mt-2.5 text-xs leading-relaxed text-[#9E968A] sm:text-sm">
                {copy.subtitle}
              </p>
            </div>

            <div
              className={`relative mt-6 overflow-hidden rounded-3xl border p-4 backdrop-blur-xl transition-all duration-500 sm:p-6 ${
                isComplete
                  ? "border-[rgba(212,175,55,0.52)] bg-[#110F0D]/95 shadow-[0_0_55px_rgba(212,175,55,0.16),0_24px_70px_rgba(0,0,0,0.8)]"
                  : "border-[rgba(212,175,55,0.2)] bg-[#0E0D0C]/90 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
              }`}
            >
              {/* Single Border Sheen Sweep on Unlock */}
              <AnimatePresence>
                {unlockSweepTick > 0 && isComplete && (
                  <motion.div
                    key={`tray-sweep-${unlockSweepTick}`}
                    aria-hidden="true"
                    initial={{ x: "-115%", opacity: 0.9 }}
                    animate={{ x: "145%", opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#F3E2B3]/14 to-transparent"
                  />
                )}
              </AnimatePresence>

              {/* Pack Size Segmented Selector */}
              <div className="mb-4 flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
                <div
                  role="tablist"
                  aria-label="Choose Discovery Tray size"
                  className="grid w-full grid-cols-3 gap-1 rounded-2xl border border-[rgba(212,175,55,0.22)] bg-[#070708] p-1 sm:inline-grid sm:w-auto"
                >
                  {TRAY_PACK_ORDER.map((key) => {
                    const spec = TRAY_PACK_SPECS[key];
                    const active = packSize === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handlePackSizeChange(key)}
                        className={`min-h-[42px] rounded-xl px-2.5 py-1.5 text-center transition-all sm:px-3.5 ${
                          active
                            ? "bg-gradient-to-r from-[#F3E2B3] to-[#D4AF37] text-[#070708] shadow-[0_4px_18px_rgba(212,175,55,0.28)]"
                            : "text-[#9E968A] hover:text-[#F7F3EB]"
                        }`}
                      >
                        <span className="block text-[11px] font-semibold leading-tight">
                          {spec.label}
                        </span>
                        <span
                          className={`tabular-nums flex items-baseline justify-center gap-1 text-[10px] leading-tight ${
                            active ? "text-[#070708]/85" : "text-[#D4AF37]"
                          }`}
                        >
                          <span
                            className={`text-[9px] line-through ${
                              active ? "text-[#070708]/55" : "text-[#9E968A]"
                            }`}
                          >
                            {formatINR(spec.mrp)}
                          </span>
                          <span className="font-semibold">
                            {formatINR(spec.price)}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <span className="text-center text-[10px] uppercase tracking-[0.18em] text-[#D4AF37] sm:text-left xl:text-right">
                  {packSpec.discountLabel} • {packSpec.savingsLabel}
                </span>
              </div>

              {/* Illuminated Slots Grid */}
              <div
                ref={trayGridRef}
                className={`grid gap-2.5 sm:gap-3.5 ${
                  packSize === "duo" ? "grid-cols-2" : "grid-cols-3"
                }`}
              >
                {slots.map((selectedId, slotIdx) => {
                  const fragrance = selectedId
                    ? FRAGRANCE_MAP[selectedId]
                    : null;
                  const isTarget = activeHighlightSlot === slotIdx;
                  const isFlashing = swapFlashSlot === slotIdx;

                  return (
                    <div
                      key={`${packSize}-slot-${slotIdx}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => setTargetedSlot(slotIdx)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setTargetedSlot(slotIdx);
                        }
                      }}
                      aria-label={
                        fragrance
                          ? `Slot 0${slotIdx + 1}: ${fragrance.name}`
                          : `Empty Slot 0${slotIdx + 1}`
                      }
                      className={`relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border text-center transition-all duration-500 ease-out focus:outline-none ${
                        isCompactSix
                          ? "min-h-[110px] p-2.5"
                          : "min-h-[150px] p-3.5 sm:p-4"
                      } ${
                        fragrance
                          ? isTarget && isComplete
                            ? "border-[#F3E2B3]/75 bg-[#151310] ring-1 ring-[#F3E2B3]/40"
                            : "border-[rgba(212,175,55,0.55)] bg-[#141210]"
                          : isTarget
                            ? "border-dashed border-[rgba(212,175,55,0.5)] bg-[#0A0A0B]"
                            : "border-dashed border-[rgba(212,175,55,0.2)] bg-[#0A0A0B]"
                      }`}
                    >
                      {fragrance && (
                        <>
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.06] to-transparent"
                          />
                          <div
                            aria-hidden="true"
                            style={{
                              background: `radial-gradient(circle at 50% 42%, ${fragrance.mistColors.auraRgba} 0%, ${fragrance.spotlightGlow} 48%, transparent 78%)`,
                            }}
                            className="pointer-events-none absolute inset-0 opacity-75 transition-opacity duration-500"
                          />
                        </>
                      )}

                      <AnimatePresence>
                        {isFlashing && (
                          <motion.div
                            key={`flash-${slotIdx}-${slots[slotIdx]}`}
                            initial={{ opacity: 0.75 }}
                            animate={{ opacity: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.42 }}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 z-20 bg-[#F3E2B3]/25"
                          />
                        )}
                      </AnimatePresence>

                      <span className="absolute left-2.5 top-2 z-10 tabular-nums text-[9px] uppercase tracking-[0.2em] text-[#9E968A]">
                        0{slotIdx + 1}
                      </span>

                      {fragrance && (
                        <button
                          type="button"
                          onClick={(e) => clearSlot(slotIdx, e)}
                          aria-label={`Remove ${fragrance.name} from Slot 0${slotIdx + 1}`}
                          className="absolute right-1.5 top-1.5 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-[rgba(212,175,55,0.28)] bg-[#070708]/85 text-[#9E968A] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}

                      <AnimatePresence mode="wait">
                        {fragrance ? (
                          <motion.div
                            key={`${fragrance.id}-${cascadeSeed}-${slotIdx}`}
                            initial={{ opacity: 0, y: -14, scale: 0.86 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.86 }}
                            transition={{
                              type: "spring",
                              stiffness: 350,
                              damping: 24,
                              delay: isStaggered ? slotIdx * 0.12 : 0,
                            }}
                            className="relative z-10 flex flex-col items-center pt-2"
                          >
                            <TesterVial10ml
                              fragrance={fragrance}
                              size={isCompactSix ? "sm" : "md"}
                            />

                            <p
                              className={`mt-1.5 font-serif leading-tight text-[#F7F3EB] ${
                                isCompactSix
                                  ? "text-xs sm:text-sm"
                                  : "text-sm sm:text-base"
                              }`}
                            >
                              {fragrance.name}
                            </p>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="empty"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="relative z-10 flex flex-col items-center pt-2 text-[#9E968A]"
                          >
                            <span
                              className={`flex items-center justify-center rounded-full border bg-[#0E0D0C] transition-all ${
                                isCompactSix ? "h-8 w-8" : "h-10 w-10"
                              } ${
                                isTarget
                                  ? "animate-pulse border-[#D4AF37]/75 shadow-[0_0_16px_rgba(212,175,55,0.28)]"
                                  : "border-[rgba(212,175,55,0.2)]"
                              }`}
                            >
                              <Plus
                                className={`${
                                  isCompactSix ? "h-3.5 w-3.5" : "h-4 w-4"
                                } text-[#D4AF37]`}
                              />
                            </span>
                            {!isCompactSix && (
                              <p className="mt-2 text-[11px] text-[#9E968A]">
                                {isTarget ? "Select fragrance" : "Empty"}
                              </p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              {/* Clean 1-Tap Pairing Presets (Zero Magic Wand Icons) */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(212,175,55,0.12)] pt-3.5">
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#9E968A]">
                  Quick Sets
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyPreset("bestsellers")}
                    className="min-h-[38px] rounded-full border border-[rgba(212,175,55,0.22)] bg-[#070708] px-3.5 py-1.5 text-[10px] uppercase tracking-[0.16em] text-[#F3E2B3] transition-colors hover:border-[#D4AF37]"
                  >
                    Bestsellers
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset("day-night")}
                    className="min-h-[38px] rounded-full border border-[rgba(212,175,55,0.22)] bg-[#070708] px-3.5 py-1.5 text-[10px] uppercase tracking-[0.16em] text-[#F3E2B3] transition-colors hover:border-[#D4AF37]"
                  >
                    Day &amp; Night
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset("surprise")}
                    className="min-h-[38px] rounded-full border border-[rgba(212,175,55,0.28)] bg-[#141210] px-3.5 py-1.5 text-[10px] uppercase tracking-[0.16em] text-[#D4AF37] transition-colors hover:border-[#D4AF37] hover:text-[#F3E2B3]"
                  >
                    Surprise Me
                  </button>
                </div>
              </div>

              {/* 6-Scent Selector Grid (Unclipped Titles + Concise 3-Word Vibes) */}
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
                {FRAGRANCES.map((fragrance) => {
                  const countSelected = slots.filter(
                    (id) => id === fragrance.id
                  ).length;
                  const active = countSelected > 0;

                  return (
                    <button
                      key={fragrance.id}
                      type="button"
                      onClick={() => handlePickScent(fragrance.id)}
                      className={`group relative flex min-h-[58px] items-center gap-2 overflow-hidden rounded-xl border p-2 text-left transition-all duration-300 sm:gap-2.5 sm:p-2.5 ${
                        active
                          ? "border-[rgba(212,175,55,0.62)] bg-gradient-to-br from-[#211A10] via-[#15120D] to-[#12100E] shadow-[0_6px_22px_rgba(212,175,55,0.12)]"
                          : "border-[rgba(212,175,55,0.16)] bg-[#070708]/80 hover:border-[rgba(212,175,55,0.42)]"
                      }`}
                    >
                      <TesterVial10ml fragrance={fragrance} size="sm" />
                      <div className="min-w-0 flex-1 pr-3">
                        <p className="font-serif text-[13px] leading-tight text-[#F7F3EB] sm:text-sm">
                          {fragrance.name}
                        </p>
                        <p className="mt-0.5 text-[10px] leading-tight text-[#9E968A]">
                          {fragrance.shortVibe}
                        </p>
                      </div>
                      {active && (
                        <span className="tabular-nums absolute right-1.5 top-1.5 rounded-full bg-[#D4AF37]/25 px-1.5 py-0.5 text-[9px] font-semibold text-[#F3E2B3]">
                          ×{countSelected}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Responsive Illuminated Bottom Summary Bar — Zero Button or Text Clipping */}
              <div
                className={`mt-4 flex w-full flex-col justify-between gap-3 rounded-2xl border px-4 py-3.5 transition-all duration-500 sm:flex-row sm:items-center sm:px-5 ${
                  isComplete
                    ? "border-[rgba(212,175,55,0.52)] bg-gradient-to-r from-[#221B0F] via-[#17130C] to-[#221B0F] shadow-[0_12px_36px_rgba(212,175,55,0.14)]"
                    : "border-[rgba(212,175,55,0.14)] bg-[#070708]/65"
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <CheckCircle2
                    className={`h-5 w-5 shrink-0 transition-colors duration-500 ${
                      isComplete ? "text-[#F3E2B3]" : "text-[#9E968A]/50"
                    }`}
                  />
                  <div className="min-w-0 flex-1 text-left">
                    <p
                      className={`text-xs font-medium leading-snug transition-colors duration-500 ${
                        isComplete ? "text-[#F3E2B3]" : "text-[#9E968A]"
                      }`}
                    >
                      {isComplete
                        ? copy.readyHeading
                        : `Select ${slotCount - filledCount} more 10ml vial${
                            slotCount - filledCount === 1 ? "" : "s"
                          }`}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 text-[11px] leading-snug text-[#9E968A]">
                      <span className="tabular-nums line-through">
                        {formatINR(packSpec.mrp)}
                      </span>
                      <span className="tabular-nums font-medium text-[#F3E2B3]">
                        {formatINR(packSpec.price)}
                      </span>
                      <span className="tabular-nums font-medium text-emerald-400/90">
                        {getPriceAnchor(packSize).discountText}
                      </span>
                      <span aria-hidden="true">•</span>
                      <span>
                        {moodSummary ||
                          (isHydrated && activeAvailableVoucher
                            ? `Active Credit: ${activeAvailableVoucher.code}`
                            : copy.creditNote)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
                  {filledCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsStaggered(false);
                        setSlots(Array.from({ length: slotCount }, () => null));
                        setTargetedSlot(0);
                      }}
                      aria-label="Reset discovery tray selection"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[rgba(212,175,55,0.24)] text-[#9E968A] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    ref={addTrayBtnRef}
                    type="button"
                    disabled={!isComplete}
                    onClick={() => {
                      if (!isComplete) return;
                      const gridRect =
                        trayGridRef.current?.getBoundingClientRect();
                      const gridInView =
                        gridRect &&
                        gridRect.bottom > 100 &&
                        gridRect.top < window.innerHeight - 80;
                      addToBagWithFlight({
                        item: {
                          kind: "duo",
                          traySize: packSize,
                          duoSelection: selectedIds,
                        },
                        scentLabel: packSpec.cartTitle,
                        sizeLabel: `${slotCount}×10ml • ${formatINR(packSpec.price)}`,
                        imageSrc: STORE_CONFIG.assets.testersBanner,
                        accentColor: "#D4AF37",
                        sourceEl: gridInView
                          ? trayGridRef.current
                          : addTrayBtnRef.current,
                      });
                    }}
                    className={`inline-flex min-h-[44px] flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-all sm:flex-initial ${
                      isComplete
                        ? "gold-button shadow-[0_8px_30px_rgba(212,175,55,0.35)]"
                        : "cursor-not-allowed border border-[rgba(212,175,55,0.18)] bg-[#141210] text-[#9E968A]/55"
                    }`}
                  >
                    <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                    <span className="tabular-nums">
                      {copy.ctaVerb} ({formatINR(packSpec.price)})
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
