"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  ShoppingBag,
  Star,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  BottleSize,
  FragranceSKU,
  SCENT_REVIEWS,
  STORE_CONFIG,
} from "@/config/storeConfig";
import { useStore } from "@/context/StoreContext";
import { formatINR, getPriceAnchor } from "@/lib/pricing";
import { PincodeLookupResult } from "@/lib/pincodeFallback";
import { ScentEvolutionScrubber } from "@/components/ScentEvolutionScrubber";
import { ProductReviewsSection } from "@/components/ProductReviewsSection";

interface ProductDetailClientProps {
  fragrance: FragranceSKU;
}

export function ProductDetailClient({ fragrance }: ProductDetailClientProps) {
  const { addToBagWithFlight } = useStore();

  const [activeSlide, setActiveSlide] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [size, setSize] = useState<BottleSize>("50ml");

  // Only the 1st accordion is open by default; 2 & 3 start cleanly collapsed
  const [openAccordions, setOpenAccordions] = useState<{
    notes: boolean;
    concentration: boolean;
    shipping: boolean;
  }>({
    notes: true,
    concentration: false,
    shipping: false,
  });

  // Compact PIN code check
  const [pinInput, setPinInput] = useState("");
  const [pinResult, setPinResult] = useState<PincodeLookupResult | null>(null);
  const [pinLoading, setPinLoading] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const heroFrameRef = useRef<HTMLDivElement | null>(null);
  const addBtnRef = useRef<HTMLButtonElement | null>(null);
  const pointerStartX = useRef<number | null>(null);

  const slides = fragrance.gallery;
  const currentSlide = slides[activeSlide] ?? slides[0];
  const priceAnchor = getPriceAnchor(size);
  const price = priceAnchor.price;
  const fragranceReviews = SCENT_REVIEWS[fragrance.id] ?? [];
  const reviewCount = fragranceReviews.length;
  const averageRating =
    reviewCount > 0
      ? (
          fragranceReviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount
        ).toFixed(1)
      : "4.9";

  const stepSlide = (delta: number) => {
    setZoomed(false);
    setActiveSlide((prev) => (prev + delta + slides.length) % slides.length);
  };

  const toggleAccordion = (key: "notes" | "concentration" | "shipping") => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePinCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pinInput.trim();
    if (!/^[1-9][0-9]{5}$/.test(clean)) {
      setPinError("Enter a valid 6-digit Indian PIN code.");
      setPinResult(null);
      return;
    }

    setPinLoading(true);
    setPinError(null);
    try {
      const res = await fetch(`/api/pincode/${clean}`);
      const data = await res.json();
      if (!res.ok) {
        setPinError(data.error ?? "Unable to check PIN code.");
        setPinResult(null);
      } else {
        setPinResult(data as PincodeLookupResult);
      }
    } catch {
      setPinError("Unable to reach delivery lookup right now.");
    } finally {
      setPinLoading(false);
    }
  };

  return (
    <>
      <section className="py-8 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
            {/* LEFT COLUMN: Crisp Multi-Image Gallery Viewer + Thumbnail Strip */}
            <div className="space-y-4 lg:col-span-6">
              <div
                ref={heroFrameRef}
                onPointerDown={(e) => {
                  pointerStartX.current = e.clientX;
                }}
                onPointerUp={(e) => {
                  if (pointerStartX.current === null) return;
                  const dx = e.clientX - pointerStartX.current;
                  pointerStartX.current = null;
                  if (Math.abs(dx) > 40) {
                    stepSlide(dx < 0 ? 1 : -1);
                  }
                }}
                className="relative aspect-[4/5] w-full touch-pan-y overflow-hidden rounded-3xl border border-[rgba(212,175,55,0.24)] bg-[#0E0D0C]"
              >
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  aria-label={zoomed ? "Reset zoom" : "Zoom image"}
                  className="relative block h-full w-full cursor-zoom-in overflow-hidden focus:outline-none"
                >
                  <Image
                    src={currentSlide.src}
                    alt={`${fragrance.name} — ${currentSlide.label}`}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 540px"
                    style={{
                      transform: zoomed ? "scale(1.45)" : "scale(1.11)",
                    }}
                    className="object-cover transition-transform duration-300 will-change-transform"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => stepSlide(-1)}
                  aria-label="Previous product photo"
                  className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-[rgba(212,175,55,0.3)] bg-[#070708]/80 p-2.5 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => stepSlide(1)}
                  aria-label="Next product photo"
                  className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-[rgba(212,175,55,0.3)] bg-[#070708]/80 p-2.5 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>

                <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 flex items-center justify-between gap-2">
                  <span className="rounded-full border border-[rgba(212,175,55,0.28)] bg-[#070708]/85 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-[#F3E2B3] backdrop-blur-md">
                    {activeSlide + 1}/{slides.length} • {currentSlide.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomed((z) => !z)}
                    className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-[rgba(212,175,55,0.28)] bg-[#070708]/85 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-[#9E968A] backdrop-blur-md hover:text-[#F7F3EB]"
                  >
                    {zoomed ? (
                      <>
                        <ZoomOut className="h-3 w-3 text-[#D4AF37]" />
                        Reset
                      </>
                    ) : (
                      <>
                        <ZoomIn className="h-3 w-3 text-[#D4AF37]" />
                        Zoom
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Clickable Thumbnail Strip */}
              <div className="grid grid-cols-6 gap-2">
                {slides.map((slide, idx) => {
                  const active = idx === activeSlide;
                  return (
                    <button
                      key={slide.src}
                      type="button"
                      onClick={() => {
                        setActiveSlide(idx);
                        setZoomed(false);
                      }}
                      aria-label={`View ${slide.label}`}
                      className={`relative aspect-[4/5] overflow-hidden rounded-xl border transition-all ${
                        active
                          ? "border-[#D4AF37] ring-1 ring-[#D4AF37]/55"
                          : "border-[rgba(212,175,55,0.18)] opacity-65 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={slide.src}
                        alt={slide.label}
                        fill
                        sizes="90px"
                        className="scale-[1.11] object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT COLUMN: Minimal Uncluttered Buying Stack + 3 Accordions */}
            <div className="space-y-6 lg:col-span-6">
              <div>
                <p className="text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
                  {fragrance.concentration} • {fragrance.shortVibe}
                </p>

                <h1 className="mt-2 font-serif text-4xl font-normal text-[#F7F3EB] sm:text-5xl">
                  {fragrance.name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="#product-reviews"
                    className="inline-flex items-center gap-1.5 text-xs text-[#F3E2B3] underline-offset-4 hover:underline"
                  >
                    <Star className="h-3.5 w-3.5 fill-[#D4AF37] text-[#D4AF37]" />
                    <span className="tabular-nums font-semibold">
                      {averageRating}
                    </span>
                    <span className="tabular-nums text-[#9E968A]">
                      ({reviewCount} reviews)
                    </span>
                  </a>

                  <div className="tabular-nums flex flex-wrap items-baseline gap-2.5">
                    <span className="text-sm text-[#9E968A] line-through">
                      {formatINR(priceAnchor.mrp)}
                    </span>
                    <p className="font-serif text-3xl text-[#F3E2B3]">
                      {formatINR(price)}
                    </p>
                    <span className="rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#070708]">
                      {priceAnchor.discountBadge}
                    </span>
                  </div>
                </div>
              </div>

              {/* Size Pill + Clean ADD TO BAG CTA */}
              <div className="space-y-3 rounded-2xl border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C]/90 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] uppercase tracking-[0.18em] text-[#9E968A]">
                    Select Volume
                  </span>
                  <div
                    role="group"
                    aria-label="Select bottle size"
                    className="inline-flex rounded-full border border-[rgba(212,175,55,0.24)] bg-[#070708] p-1"
                  >
                    {(["50ml", "10ml"] as BottleSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSize(sz)}
                        className={`tabular-nums rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                          size === sz
                            ? "bg-[#D4AF37] text-[#070708]"
                            : "text-[#9E968A] hover:text-[#F7F3EB]"
                        }`}
                      >
                        {sz} • {formatINR(STORE_CONFIG.pricing[sz])}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  ref={addBtnRef}
                  type="button"
                  onClick={() =>
                    addToBagWithFlight({
                      item: {
                        kind: "single",
                        id: fragrance.id,
                        size,
                      },
                      scentLabel: fragrance.name,
                      sizeLabel: size,
                      imageSrc:
                        size === "10ml"
                          ? STORE_CONFIG.assets.testersBanner
                          : fragrance.heroImage,
                      accentColor: fragrance.liquidTopColor,
                      sourceEl: heroFrameRef.current ?? addBtnRef.current,
                    })
                  }
                  className="tabular-nums gold-button flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-semibold uppercase tracking-[0.2em]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  ADD TO BAG • {formatINR(price)}
                </button>

                {/* Compact PIN Delivery Check */}
                <form
                  onSubmit={handlePinCheck}
                  className="flex items-center gap-2 border-t border-[rgba(212,175,55,0.14)] pt-3"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinInput}
                    onChange={(e) =>
                      setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="Check delivery PIN (e.g. 400050)"
                    className="tabular-nums min-w-0 flex-1 rounded-lg border border-[rgba(212,175,55,0.18)] bg-[#070708] px-3 py-1.5 text-xs text-[#F7F3EB] placeholder:text-[#9E968A]/65 focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={pinLoading}
                    className="rounded-lg border border-[rgba(212,175,55,0.3)] bg-[#141210] px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#F3E2B3] transition-colors hover:border-[#D4AF37] disabled:opacity-60"
                  >
                    {pinLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      "Check"
                    )}
                  </button>
                </form>

                {pinError && (
                  <p className="text-[11px] text-red-300">{pinError}</p>
                )}
                {pinResult && (
                  <p className="text-[11px] text-[#F3E2B3]">
                    {pinResult.city}, {pinResult.state} • Estimated delivery{" "}
                    <strong>{pinResult.eta}</strong> • COD available
                  </p>
                )}
              </div>

              {/* 3 Clean Collapsible Accordions (1st open by default) */}
              <div className="divide-y divide-[rgba(212,175,55,0.16)] overflow-hidden rounded-2xl border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C]/85">
                {/* Accordion 1: Fragrance Notes & 12-Hour Evolution */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion("notes")}
                    aria-expanded={openAccordions.notes}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[#F7F3EB]"
                  >
                    <span>Fragrance Notes & 12-Hour Evolution</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#D4AF37] transition-transform ${
                        openAccordions.notes ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {openAccordions.notes && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24 }}
                        className="overflow-hidden border-t border-[rgba(212,175,55,0.12)]"
                      >
                        <div className="space-y-4 p-5">
                          <p className="text-xs leading-relaxed text-[#9E968A]">
                            {fragrance.story}
                          </p>
                          <ScentEvolutionScrubber fragrance={fragrance} />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Accordion 2: Concentration & Performance */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion("concentration")}
                    aria-expanded={openAccordions.concentration}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[#F7F3EB]"
                  >
                    <span>Concentration & Performance</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#D4AF37] transition-transform ${
                        openAccordions.concentration ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {openAccordions.concentration && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden border-t border-[rgba(212,175,55,0.12)]"
                      >
                        <ul className="space-y-2 p-5 text-xs leading-relaxed text-[#9E968A]">
                          <li>
                            • <strong className="text-[#F7F3EB]">25% Extrait Oil:</strong> More than double standard 10% Eau de Parfum concentration.
                          </li>
                          <li>
                            • <strong className="text-[#F7F3EB]">{fragrance.longevity}:</strong> Macerated for high-projection performance in Indian warmth.
                          </li>
                          <li>
                            • <strong className="text-[#F7F3EB]">Occasion Fit:</strong> {fragrance.fitSummary}.
                          </li>
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Accordion 3: Shipping & Bottle Credit */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion("shipping")}
                    aria-expanded={openAccordions.shipping}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[#F7F3EB]"
                  >
                    <span>Shipping & Bottle Credit</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#D4AF37] transition-transform ${
                        openAccordions.shipping ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {openAccordions.shipping && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden border-t border-[rgba(212,175,55,0.12)]"
                      >
                        <div className="space-y-2 p-5 text-xs leading-relaxed text-[#9E968A]">
                          <p>
                            Dispatches within {STORE_CONFIG.shipping.dispatchWindow}; complimentary pan-India shipping above{" "}
                            {formatINR(STORE_CONFIG.shipping.freeAbove)} (standard{" "}
                            {formatINR(STORE_CONFIG.shipping.standardFee)}).
                          </p>
                          <p>
                            Order the {formatINR(STORE_CONFIG.pricing.duo)} 2-Tester Discovery Duo (100% cashback) or any Discovery Tray to earn a{" "}
                            {formatINR(STORE_CONFIG.coupons.cashbackAmount)} credit toward any 50ml bottle (pay ₹91).
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ProductReviewsSection fragrance={fragrance} />
    </>
  );
}
