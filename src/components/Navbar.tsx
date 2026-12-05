"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
} from "framer-motion";
import { useStore } from "@/context/StoreContext";

interface NavbarProps {
  backHref?: string;
  backLabel?: string;
}

const TRACKED_SECTIONS = [
  { id: "vault", label: "Vault", mobileLabel: "THE VAULT" },
  { id: "discovery", label: "Discovery", mobileLabel: "DISCOVERY" },
  { id: "scent-finder", label: "Scent Finder", mobileLabel: "SCENT FINDER" },
  { id: "collection", label: "Collection", mobileLabel: "COLLECTION" },
  { id: "faqs", label: "FAQs", mobileLabel: "FAQS" },
] as const;

type TrackedSectionId = (typeof TRACKED_SECTIONS)[number]["id"];

export function Navbar({ backHref, backLabel }: NavbarProps) {
  const {
    totals,
    isHydrated,
    setBagOpen,
    bagButtonRef,
    bagImpactTick,
  } = useStore();

  const [activeSection, setActiveSection] = useState<TrackedSectionId | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const progressScaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (backHref) return;
    const syncScrolled = () => setIsScrolled(window.scrollY >= 40);
    const rafId = window.requestAnimationFrame(syncScrolled);
    window.addEventListener("scroll", syncScrolled, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", syncScrolled);
    };
  }, [backHref]);

  useEffect(() => {
    if (backHref) return;

    const elements = TRACKED_SECTIONS.map((s) => ({
      id: s.id,
      el: document.getElementById(s.id),
    })).filter((entry): entry is { id: TrackedSectionId; el: HTMLElement } =>
      Boolean(entry.el)
    );

    if (elements.length === 0) return;

    const pickByScrollPosition = () => {
      const triggerY = 175;
      let current: TrackedSectionId | null = null;
      for (const { id, el } of elements) {
        if (el.getBoundingClientRect().top <= triggerY) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id as TrackedSectionId);
        } else {
          pickByScrollPosition();
        }
      },
      {
        rootMargin: "-25% 0px -48% 0px",
        threshold: [0.05, 0.25, 0.5],
      }
    );

    for (const { el } of elements) {
      observer.observe(el);
    }

    pickByScrollPosition();
    window.addEventListener("scroll", pickByScrollPosition, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", pickByScrollPosition);
    };
  }, [backHref]);

  const itemCount = isHydrated ? totals.itemCount : 0;
  const activeMeta = activeSection
    ? TRACKED_SECTIONS.find((s) => s.id === activeSection) ?? null
    : null;

  const headerClass = backHref
    ? "sticky top-0 z-40 border-b border-[#D4AF37]/15 bg-[#070708]/95 backdrop-blur-md"
    : isScrolled
      ? "fixed inset-x-0 top-0 z-40 border-b border-[#D4AF37]/15 bg-[#070708]/95 backdrop-blur-md shadow-[0_10px_32px_rgba(0,0,0,0.65)] transition-all duration-300"
      : "fixed inset-x-0 top-0 z-40 border-b border-white/5 bg-gradient-to-b from-[#070708]/85 via-[#070708]/45 to-transparent backdrop-blur-sm transition-all duration-300";

  return (
    <header className={headerClass}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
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
              aria-label="AROMANIA Home"
              className="group hidden items-center gap-2.5 py-1 focus:outline-none sm:flex"
            >
              <Image
                src="/images/brand/logo-emblem.png"
                alt="AROMANIA Lotus-A monogram"
                width={40}
                height={40}
                priority
                className="h-9 w-9 shrink-0 object-contain transition-[filter] duration-200 group-hover:brightness-110 md:h-10 md:w-10"
              />
              <span className="flex flex-col leading-none">
                <span className="font-serif text-lg font-semibold uppercase tracking-[0.26em] text-[#F7F3EB] md:text-xl">
                  AROMANIA
                </span>
                <span className="mt-1 whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.28em] text-[#D4AF37] md:text-[10px]">
                  ESSENCE OF ELEGANCE
                </span>
              </span>
            </Link>
          </div>
        ) : (
          <Link
            href="/"
            onClick={(e) => {
              if (window.location.pathname === "/") {
                e.preventDefault();
                setActiveSection(null);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            aria-label="AROMANIA — Essence of Elegance"
            className="group flex shrink-0 items-center gap-2 py-1 focus:outline-none sm:gap-2.5"
          >
            <Image
              src="/images/brand/logo-emblem.png"
              alt="AROMANIA Lotus-A monogram"
              width={40}
              height={40}
              priority
              className="h-9 w-9 shrink-0 object-contain transition-[filter] duration-200 group-hover:brightness-110 md:h-10 md:w-10"
            />
            <span className="flex flex-col leading-none">
              <span className="font-serif text-lg font-semibold uppercase tracking-[0.26em] text-[#F7F3EB] md:text-xl">
                AROMANIA
              </span>
              <span className="mt-1 whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.28em] text-[#D4AF37] md:text-[10px]">
                ESSENCE OF ELEGANCE
              </span>
            </span>
          </Link>
        )}

        {/* Active Section Indicator Pill (hidden on hero until #vault enters view; shown 480px–1023px) */}
        {!backHref && activeMeta && (
          <a
            href={`#${activeMeta.id}`}
            className="hidden min-[480px]:inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[rgba(212,175,55,0.28)] bg-[#0E0D0C]/90 px-2.5 py-1 lg:hidden"
          >
            <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#D4AF37]" />
            <span className="whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.12em] text-[#F3E2B3]">
              {activeMeta.mobileLabel}
            </span>
          </a>
        )}

        {/* Desktop Gliding Section Tracker Nav */}
        {!backHref && (
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-0.5 rounded-full border border-[rgba(212,175,55,0.14)] bg-[#0E0D0C]/75 p-1 lg:flex"
          >
            {TRACKED_SECTIONS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setActiveSection(item.id)}
                  className={`relative whitespace-nowrap px-3 py-1.5 text-[10.5px] uppercase tracking-[0.15em] transition-colors lg:px-3.5 lg:text-[11px] ${
                    isActive
                      ? "font-medium text-[#F3E2B3]"
                      : "text-[#9E968A] hover:text-[#F7F3EB]"
                  }`}
                >
                  {isActive && (
                    <>
                      <motion.span
                        layoutId="activeNavIndicator"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 -z-10 rounded-full border border-[rgba(212,175,55,0.34)] bg-[rgba(212,175,55,0.14)] shadow-[0_0_16px_rgba(212,175,55,0.18)]"
                      />
                      <motion.span
                        layoutId="activeNavHairline"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-x-3 bottom-0 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[#F3E2B3] to-transparent"
                      />
                    </>
                  )}
                  <span className="relative z-10">{item.label}</span>
                </a>
              );
            })}
          </nav>
        )}

        <div className="relative flex shrink-0 items-center">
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
            className="relative flex min-h-[38px] items-center gap-1.5 rounded-full border border-[rgba(212,175,55,0.28)] bg-[#0E0D0C] px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#F7F3EB] transition-colors hover:border-[rgba(212,175,55,0.55)] hover:text-[#F3E2B3] sm:min-h-[44px] sm:gap-2 sm:px-3.5 sm:py-2 sm:text-xs sm:tracking-[0.16em]"
          >
            <ShoppingBag className="h-4 w-4 text-[#D4AF37]" />
            <span>Bag</span>
            <span className="tabular-nums inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D4AF37] px-1.5 text-[11px] font-semibold text-[#070708]">
              {itemCount}
            </span>
          </motion.button>
        </div>
      </div>

      {/* Razor-Thin Molten-Gold Scroll Progress Beam */}
      {!backHref && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: progressScaleX, transformOrigin: "0% 50%" }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-[#9A7422] via-[#F3E2B3] to-[#D4AF37]"
        />
      )}
    </header>
  );
}
