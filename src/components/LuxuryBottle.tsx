"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { FragranceSKU } from "@/config/storeConfig";

interface LuxuryBottleProps {
  fragrance: FragranceSKU;
  isActive?: boolean;
  loading?: "eager" | "lazy";
  decoding?: "async" | "sync";
  spritzBurstId?: number;
  showCapCue?: boolean;
  nozzleRef?: React.Ref<HTMLSpanElement>;
  onCapClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onBodyClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export function LuxuryBottle({
  fragrance,
  isActive = true,
  loading = "lazy",
  decoding = "async",
  spritzBurstId = 0,
  showCapCue = false,
  nozzleRef,
  onCapClick,
  onBodyClick,
}: LuxuryBottleProps) {
  const controls = useAnimationControls();

  useEffect(() => {
    if (!spritzBurstId || !isActive) return;

    // Tactile hydraulic press recoil (y: +5px, scale: 0.98) -> crisp spring back
    controls.stop();
    controls.set({ y: 5, scale: 0.98 });
    void controls.start({
      y: 0,
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 700,
        damping: 23,
        mass: 0.5,
      },
    });
  }, [controls, isActive, spritzBurstId]);

  return (
    <motion.div
      animate={controls}
      style={{
        filter: isActive
          ? "drop-shadow(0 26px 38px rgba(0, 0, 0, 0.9))"
          : undefined,
      }}
      className="relative aspect-[4/5] w-[232px] select-none overflow-visible md:w-[292px]"
    >
      {/* Synced Scent-Colored Rim-Glow Pulse Behind Bottle on Spritz */}
      <AnimatePresence>
        {spritzBurstId > 0 && isActive && (
          <motion.div
            key={`rim-${spritzBurstId}`}
            initial={{ scale: 0.92, opacity: 0.95 }}
            animate={{ scale: 1.24, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            aria-hidden="true"
            style={{
              background: `radial-gradient(circle at 50% 24%, ${fragrance.mistColors.auraRgba} 0%, ${fragrance.spotlightGlow} 46%, transparent 78%)`,
            }}
            className="pointer-events-none absolute -inset-6 -z-10 rounded-3xl blur-xl will-change-transform"
          />
        )}
      </AnimatePresence>

      {/* Exact Top-Center Nozzle Anchor Read Dynamically on Every Click */}
      <span
        ref={nozzleRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[17%] h-0 w-0"
      />

      {/* Subtle Whisper Breathing Gold Hotspot Ring on Cap Before First Spritz */}
      {showCapCue && isActive && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[17%] z-30 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
        >
          <motion.span
            animate={{ scale: [0.85, 1.55, 0.85], opacity: [0.55, 0.08, 0.55] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 rounded-full border border-[#F3E2B3]/60"
          />
          <motion.span
            animate={{ scale: [0.9, 1.2, 0.9], opacity: [0.45, 0.85, 0.45] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            className="h-2.5 w-2.5 rounded-full border border-[#D4AF37]/80 bg-[#F3E2B3]/25 shadow-[0_0_12px_rgba(243,226,179,0.55)]"
          />
        </span>
      )}

      {/* Pure Gallery-Grade Bottle Frame — Zero Floating Badges or Clutter */}
      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-[rgba(212,175,55,0.32)] bg-[#0E0D0C]">
        <Image
          src={fragrance.heroImage}
          alt={`${fragrance.name} ${fragrance.concentration} bottle`}
          fill
          loading={loading}
          decoding={decoding}
          sizes="(max-width: 768px) 256px, 322px"
          className="scale-[1.11] object-cover object-center"
        />

        {/* Subtle Atmospheric Edge Shading Only */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070708]/35 via-transparent to-[#070708]/10"
        />

        {/* Top 30% Cap Hit-Area with Tactile Depression & Soft Gold Hover Shimmer */}
        {onCapClick && (
          <motion.button
            type="button"
            onClick={onCapClick}
            whileTap={isActive ? { y: 5, scale: 0.98 } : undefined}
            aria-label={`Tap cap to spritz ${fragrance.name}`}
            className="group/cap absolute inset-x-4 top-0 z-20 flex h-[30%] cursor-pointer items-start justify-center rounded-t-2xl pt-2 focus:outline-none"
          >
            {isActive && (
              <span
                aria-hidden="true"
                className="h-9 w-24 rounded-full bg-[radial-gradient(circle,rgba(243,226,179,0.34)_0%,rgba(212,175,55,0)_72%)] opacity-0 blur-sm transition-opacity duration-300 group-hover/cap:opacity-100"
              />
            )}
          </motion.button>
        )}

        {/* Interactive Lower 70% Bottle Body Hit-Area for Olfactory Pyramid */}
        {onBodyClick && (
          <button
            type="button"
            onClick={onBodyClick}
            aria-label={`Tap bottle to view ${fragrance.name} scent notes`}
            className="absolute inset-x-0 bottom-0 top-[30%] z-20 cursor-pointer focus:outline-none"
          />
        )}
      </div>
    </motion.div>
  );
}
