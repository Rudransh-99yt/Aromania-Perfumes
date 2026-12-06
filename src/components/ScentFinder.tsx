"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, RotateCcw, ShoppingBag } from "lucide-react";
import {
  BottleSize,
  FragranceSKU,
  QUIZ_OCCASIONS,
  QUIZ_VIBES,
  QuizOccasion,
  QuizVibe,
  recommendFragrances,
  STORE_CONFIG,
} from "@/config/storeConfig";
import { useStore } from "@/context/StoreContext";
import { formatINR, getPriceAnchor } from "@/lib/pricing";

function getMinimalNotePills(fragrance: FragranceSKU): string[] {
  const topNote = fragrance.notes.top[0] ?? "";
  const rawHeart = fragrance.notes.heart[0] ?? "";
  const heartNote =
    rawHeart === "Jasmine" && fragrance.id === "fresh-breeze"
      ? "White Jasmine"
      : rawHeart;
  const baseNote = fragrance.notes.base[0] ?? "";
  return [topNote, heartNote, baseNote].filter(Boolean);
}

interface MatchCardProps {
  badge: "PRIMARY MATCH" | "BACKUP MATCH";
  fragrance: FragranceSKU;
  selectedSize: BottleSize;
  onSelectSize: (size: BottleSize) => void;
  emphasized?: boolean;
}

function FinderMatchCard({
  badge,
  fragrance,
  selectedSize,
  onSelectSize,
  emphasized = false,
}: MatchCardProps) {
  const { addToBagWithFlight } = useStore();
  const matchImgRef = useRef<HTMLAnchorElement | null>(null);
  const addBtnRef = useRef<HTMLButtonElement | null>(null);
  const pills = getMinimalNotePills(fragrance);
  const priceAnchor = getPriceAnchor(selectedSize);

  return (
    <div
      className={`flex flex-col justify-between rounded-2xl border p-4 sm:p-5 ${
        emphasized
          ? "border-[rgba(212,175,55,0.48)] bg-[#141210]"
          : "border-[rgba(212,175,55,0.24)] bg-[#0E0D0C]"
      }`}
    >
      <div>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <span
            className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-[0.22em] ${
              emphasized
                ? "border-[rgba(212,175,55,0.4)] bg-[#D4AF37]/15 text-[#F3E2B3]"
                : "border-[rgba(212,175,55,0.24)] bg-[#141210] text-[#9E968A]"
            }`}
          >
            {badge}
          </span>

          <Link
            href={`/product/${fragrance.id}`}
            className="text-[11px] uppercase tracking-[0.16em] text-[#D4AF37] transition-colors hover:text-[#F3E2B3] hover:underline"
          >
            View Details →
          </Link>
        </div>

        <div className="grid grid-cols-[84px_1fr] items-start gap-3.5 sm:grid-cols-[112px_1fr] sm:gap-4">
          <Link
            ref={matchImgRef}
            href={`/product/${fragrance.id}`}
            aria-label={`Inspect ${fragrance.name}`}
            className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-[rgba(212,175,55,0.28)] bg-[#070708]"
          >
            <Image
              src={fragrance.heroImage}
              alt={`${fragrance.name} bottle`}
              fill
              loading="lazy"
              decoding="async"
              sizes="(max-width: 640px) 84px, 112px"
              className="scale-[1.11] object-cover object-center transition-transform duration-500 hover:scale-[1.15]"
            />
            <span className="tabular-nums pointer-events-none absolute left-1.5 top-1.5 z-10 rounded-full bg-[#D4AF37] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#070708] shadow-sm">
              {priceAnchor.discountBadge}
            </span>
          </Link>

          <div className="min-w-0">
            <Link
              href={`/product/${fragrance.id}`}
              className="block font-serif text-2xl text-[#F7F3EB] transition-colors hover:text-[#F3E2B3] sm:text-3xl"
            >
              {fragrance.name}
            </Link>
            <p className="mt-0.5 text-xs text-[#9E968A]">{fragrance.family}</p>

            <div className="tabular-nums mt-2 flex flex-wrap items-baseline gap-1.5">
              <span className="text-xs text-[#9E968A] line-through">
                {formatINR(priceAnchor.mrp)}
              </span>
              <span className="font-serif text-xl font-medium text-[#F7F3EB]">
                {formatINR(priceAnchor.price)}
              </span>
              <span className="text-xs font-medium text-emerald-400/90">
                {priceAnchor.discountText}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {pills.map((note) => (
                <span
                  key={note}
                  className="rounded-full border border-[rgba(212,175,55,0.2)] bg-[#070708]/90 px-2.5 py-0.5 text-[10px] tracking-wide text-[#F3E2B3]"
                >
                  {note}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[rgba(212,175,55,0.14)] pt-4">
        <div
          role="group"
          aria-label={`Select volume for ${fragrance.name}`}
          className="inline-flex rounded-full border border-[rgba(212,175,55,0.24)] bg-[#070708] p-1"
        >
          {(["50ml", "10ml"] as BottleSize[]).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => onSelectSize(sz)}
              className={`tabular-nums rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                selectedSize === sz
                  ? "bg-[#D4AF37] text-[#070708]"
                  : "text-[#9E968A] hover:text-[#F7F3EB]"
              }`}
            >
              {sz} ({formatINR(STORE_CONFIG.pricing[sz])})
            </button>
          ))}
        </div>

        <button
          ref={addBtnRef}
          type="button"
          onClick={() =>
            addToBagWithFlight({
              item: {
                kind: "single",
                id: fragrance.id,
                size: selectedSize,
              },
              scentLabel: fragrance.name,
              sizeLabel: selectedSize,
              imageSrc:
                selectedSize === "10ml"
                  ? STORE_CONFIG.assets.testersBanner
                  : fragrance.heroImage,
              accentColor: fragrance.liquidTopColor,
              sourceEl: matchImgRef.current ?? addBtnRef.current,
            })
          }
          className="gold-button inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em]"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          ADD TO BAG
        </button>
      </div>
    </div>
  );
}

export function ScentFinder() {
  const { addToBagWithFlight } = useStore();

  const [occasion, setOccasion] = useState<QuizOccasion | null>(null);
  const [vibe, setVibe] = useState<QuizVibe | null>(null);
  const [primarySize, setPrimarySize] = useState<BottleSize>("50ml");
  const [backupSize, setBackupSize] = useState<BottleSize>("10ml");

  const duoBridgeBtnRef = useRef<HTMLButtonElement | null>(null);

  const result =
    occasion && vibe ? recommendFragrances(occasion, vibe) : null;

  const resetFinder = () => {
    setOccasion(null);
    setVibe(null);
  };

  return (
    <section
      id="scent-finder"
      className="scroll-mt-24 border-b border-[rgba(212,175,55,0.16)] bg-[#0E0D0C]/55 py-16 md:py-24"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.32em] text-[#D4AF37]">
              Private Consultation
            </p>
            <h2 className="mt-2 font-serif text-3xl font-normal text-[#F7F3EB] sm:text-5xl">
              Personal{" "}
              <span className="italic text-[#F3E2B3]">Scent Finder</span>
            </h2>
          </div>

          {(occasion || vibe) && (
            <button
              type="button"
              onClick={resetFinder}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[rgba(212,175,55,0.24)] px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-[#9E968A] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
            >
              <RotateCcw className="h-3 w-3" />
              Retake Finder
            </button>
          )}
        </div>

        <div className="mt-8 rounded-3xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/90 p-4 sm:p-8">
          <AnimatePresence mode="wait">
            {!occasion ? (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22 }}
              >
                <p className="text-[11px] uppercase tracking-[0.24em] text-[#D4AF37]">
                  01 • Occasion
                </p>
                <h3 className="mt-1.5 font-serif text-2xl text-[#F7F3EB]">
                  Choose your setting
                </h3>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {QUIZ_OCCASIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setOccasion(item.id)}
                      className="group flex min-h-[72px] items-center justify-between gap-4 rounded-2xl border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C] p-5 text-left transition-all hover:border-[rgba(212,175,55,0.5)]"
                    >
                      <div>
                        <p className="font-serif text-xl text-[#F7F3EB] group-hover:text-[#F3E2B3]">
                          {item.label}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#9E968A]">
                          {item.subtitle}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#D4AF37] transition-transform group-hover:translate-x-1" />
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : !vibe ? (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22 }}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] uppercase tracking-[0.24em] text-[#D4AF37]">
                    02 • Scent Mood
                  </p>
                  <button
                    type="button"
                    onClick={() => setOccasion(null)}
                    className="min-h-[36px] text-xs text-[#9E968A] underline-offset-4 hover:text-[#F7F3EB] hover:underline"
                  >
                    Back
                  </button>
                </div>
                <h3 className="mt-1.5 font-serif text-2xl text-[#F7F3EB]">
                  Choose your olfactory direction
                </h3>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {QUIZ_VIBES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setVibe(item.id)}
                      className="group flex min-h-[72px] items-center justify-between gap-4 rounded-2xl border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C] p-5 text-left transition-all hover:border-[rgba(212,175,55,0.5)]"
                    >
                      <div>
                        <p className="font-serif text-xl text-[#F7F3EB] group-hover:text-[#F3E2B3]">
                          {item.label}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#9E968A]">
                          {item.subtitle}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#D4AF37] transition-transform group-hover:translate-x-1" />
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : result ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-5"
              >
                <div className="border-b border-[rgba(212,175,55,0.16)] pb-4">
                  <p className="text-[11px] uppercase tracking-[0.24em] text-[#D4AF37]">
                    Your Match
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#9E968A] sm:text-sm">
                    {result.rationale}
                  </p>
                </div>

                {/* 100% Symmetric Primary + Backup Match Cards */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FinderMatchCard
                    badge="PRIMARY MATCH"
                    fragrance={result.primary}
                    selectedSize={primarySize}
                    onSelectSize={setPrimarySize}
                    emphasized
                  />

                  <FinderMatchCard
                    badge="BACKUP MATCH"
                    fragrance={result.backup}
                    selectedSize={backupSize}
                    onSelectSize={setBackupSize}
                  />
                </div>

                {/* High-Converting 1-Tap Cashback Duo Bridge */}
                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[rgba(212,175,55,0.42)] bg-gradient-to-r from-[#1C160C] via-[#12100E] to-[#1C160C] px-4 py-4 sm:flex-row sm:items-center sm:px-6">
                  <p className="text-xs leading-relaxed text-[#F3E2B3] sm:text-sm">
                    Can&apos;t decide? Try both matches as 10ml vials for{" "}
                    <span className="tabular-nums text-[#9E968A] line-through">
                      {formatINR(STORE_CONFIG.pricing.duoMrp)}
                    </span>{" "}
                    <span className="tabular-nums font-semibold">
                      {formatINR(STORE_CONFIG.pricing.duo)}
                    </span>{" "}
                    <span className="text-emerald-400/90">(35% off)</span>, with
                    100% cashback toward your full bottle.
                  </p>

                  <button
                    ref={duoBridgeBtnRef}
                    type="button"
                    onClick={() =>
                      addToBagWithFlight({
                        item: {
                          kind: "duo",
                          traySize: "duo",
                          duoSelection: [result.primary.id, result.backup.id],
                        },
                        scentLabel: "2-Tester Discovery Duo",
                        sizeLabel: `${result.primary.name} + ${result.backup.name}`,
                        imageSrc: STORE_CONFIG.assets.testersBanner,
                        accentColor: "#D4AF37",
                        sourceEl: duoBridgeBtnRef.current,
                      })
                    }
                    className="tabular-nums gold-button inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] sm:w-auto"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>ADD BOTH AS ₹258 TESTER DUO</span>
                  </button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
