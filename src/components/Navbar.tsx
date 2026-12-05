"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { STORE_CONFIG } from "@/config/storeConfig";
import { useStore } from "@/context/StoreContext";

interface NavbarProps {
  backHref?: string;
  backLabel?: string;
}

export function Navbar({ backHref, backLabel }: NavbarProps) {
  const {
    totals,
    isHydrated,
    setBagOpen,
    bagButtonRef,
    bagImpactTick,
  } = useStore();

  const itemCount = isHydrated ? totals.itemCount : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-[rgba(212,175,55,0.18)] bg-[#070708]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {backHref ? (
          <div className="flex items-center gap-4">
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#9E968A] transition-colors hover:text-[#F3E2B3]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span className="hidden sm:inline">
                {backLabel || "Back to Collection"}
              </span>
              <span className="sm:hidden">Collection</span>
            </Link>
            <span className="hidden h-4 w-[1px] bg-[rgba(212,175,55,0.22)] sm:inline-block" />
            <Link
              href="/"
              className="hidden flex-col leading-none focus:outline-none sm:flex"
            >
              <span className="font-serif text-lg tracking-[0.22em] text-[#F7F3EB]">
                {STORE_CONFIG.brand.name}
              </span>
            </Link>
          </div>
        ) : (
          <Link
            href="/#vault"
            className="flex flex-col leading-none focus:outline-none"
          >
            <span className="font-serif text-xl tracking-[0.22em] text-[#F7F3EB] sm:text-2xl">
              {STORE_CONFIG.brand.name}
            </span>
            <span className="mt-0.5 text-[9px] uppercase tracking-[0.28em] text-[#D4AF37]">
              {STORE_CONFIG.brand.tagline}
            </span>
          </Link>
        )}

        {!backHref && (
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-7 text-xs uppercase tracking-[0.18em] text-[#9E968A] md:flex"
          >
            <a href="#vault" className="transition-colors hover:text-[#F3E2B3]">
              Vault
            </a>
            <a
              href="#discovery-tray"
              className="transition-colors hover:text-[#F3E2B3]"
            >
              Discovery Tray
            </a>
            <a
              href="#scent-finder"
              className="transition-colors hover:text-[#F3E2B3]"
            >
              Scent Finder
            </a>
            <a
              href="#collection"
              className="transition-colors hover:text-[#F3E2B3]"
            >
              Collection
            </a>
          </nav>
        )}

        <div className="relative flex items-center">
          <AnimatePresence>
            {bagImpactTick > 0 && (
              <motion.span
                key={bagImpactTick}
                initial={{ scale: 0.9, opacity: 0.85 }}
                animate={{ scale: 2.15, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.65, ease: "easeOut" }}
                className="pointer-events-none absolute inset-0 rounded-full border border-[#F3E2B3]"
              />
            )}
          </AnimatePresence>

          <motion.button
            ref={bagButtonRef}
            type="button"
            onClick={() => setBagOpen(true)}
            key={`bag-btn-${bagImpactTick}`}
            animate={
              bagImpactTick > 0
                ? { scale: [1, 1.16, 0.96, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 0.42, ease: "easeOut" }}
            aria-label={`Open shopping bag with ${itemCount} items`}
            className="relative flex min-h-[44px] items-center gap-2 rounded-full border border-[rgba(212,175,55,0.28)] bg-[#0E0D0C] px-3.5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[#F7F3EB] transition-colors hover:border-[rgba(212,175,55,0.55)] hover:text-[#F3E2B3]"
          >
            <ShoppingBag className="h-4 w-4 text-[#D4AF37]" />
            <span>Bag</span>
            <span className="tabular-nums inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D4AF37] px-1.5 text-[11px] font-semibold text-[#070708]">
              {itemCount}
            </span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
