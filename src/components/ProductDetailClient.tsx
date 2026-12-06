"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Gift,
  Loader2,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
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
import { ProductLightbox } from "@/components/ProductLightbox";

interface ProductDetailClientProps {
  fragrance: FragranceSKU;
}

type PdpTabKey = "story" | "performance" | "delivery";

const PDP_TABS: Array<{ key: PdpTabKey; label: string }> = [
  { key: "story", label: "SCENT STORY" },
  { key: "performance", label: "PERFORMANCE" },
  { key: "delivery", label: "DELIVERY & CREDIT" },
];

export function ProductDetailClient({ fragrance }: ProductDetailClientProps) {
  const { addToBagWithFlight } = useStore();

  const [activeSlide, setActiveSlide] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [size, setSize] = useState<BottleSize>("50ml");
  const [activeTab, setActiveTab] = useState<PdpTabKey>("story");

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
    setActiveSlide((prev) => (prev + delta + slides.length) % slides.length);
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
            {/* LEFT COLUMN: 100% Clean Unobstructed Gallery Viewer + Thumbnail Strip */}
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
                onPointerCancel={() => {
                  pointerStartX.current = null;
                }}
                className="group relative aspect-[4/5] w-full touch-pan-y overflow-hidden rounded-3xl border border-[rgba(212,175,55,0.24)] bg-[#0E0D0C]"
              >
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={`Open full-screen view of ${fragrance.name} (${currentSlide.label})`}
                  className="relative block h-full w-full cursor-zoom-in overflow-hidden focus:outline-none"
                >
                  <Image
                    src={currentSlide.src}
                    alt={`${fragrance.name} — ${currentSlide.label}`}
                    fill
                    loading="eager"
                    fetchPriority="high"
                    decoding="sync"
                    sizes="(max-width: 1024px) 100vw, 540px"
                    className="scale-[1.11] object-cover transition-transform duration-500 group-hover:scale-[1.14] will-change-transform"
                  />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    stepSlide(-1);
                  }}
                  aria-label="Previous product photo"
                  className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.3)] bg-[#070708]/80 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    stepSlide(1);
                  }}
                  aria-label="Next product photo"
                  className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.3)] bg-[#070708]/80 text-[#F3E2B3] backdrop-blur-md transition-colors hover:border-[#D4AF37]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Clickable Thumbnail Strip */}
              <div className="grid grid-cols-6 gap-2">
                {slides.map((slide, idx) => {
                  const active = idx === activeSlide;
                  return (
                    <button
                      key={slide.src}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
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
                        loading="lazy"
                        decoding="async"
                        sizes="90px"
                        className="scale-[1.11] object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT COLUMN: High-Contrast Buying Stack + Editorial 3-Tab Switcher */}
            <div className="space-y-6 lg:col-span-6">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#E5C468]">
                  {fragrance.concentration} • {fragrance.shortVibe}
                </p>

                <h1 className="mt-2 font-serif text-4xl font-normal text-[#F7F3EB] sm:text-5xl">
                  {fragrance.name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="#product-reviews"
                    className="inline-flex items-center gap-1.5 text-sm text-[#F3E2B3] underline-offset-4 hover:underline"
                  >
                    <Star className="h-3.5 w-3.5 fill-[#D4AF37] text-[#D4AF37]" />
                    <span className="tabular-nums font-semibold">
                      {averageRating}
                    </span>
                    <span className="tabular-nums text-[#DDD6C8]">
                      ({reviewCount} reviews)
                    </span>
                  </a>

                  <div className="tabular-nums flex flex-wrap items-baseline gap-2.5">
                    <span className="text-sm text-[#A8A095] line-through">
                      {formatINR(priceAnchor.mrp)}
                    </span>
                    <p className="font-serif text-3xl text-[#F7F3EB]">
                      {formatINR(price)}
                    </p>
                    <span className="rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#070708]">
                      {priceAnchor.discountBadge}
                    </span>
                  </div>
                </div>
              </div>

              {/* Size Pill + Clean ADD TO BAG CTA */}
              <div className="space-y-3 rounded-2xl border border-[rgba(212,175,55,0.22)] bg-[#0E0D0C]/90 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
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
                            : "text-[#DDD6C8] hover:text-[#F7F3EB]"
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
                    className="tabular-nums min-w-0 flex-1 rounded-lg border border-[rgba(212,175,55,0.18)] bg-[#070708] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#A8A095] focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={pinLoading}
                    className="min-h-[36px] rounded-lg border border-[rgba(212,175,55,0.3)] bg-[#141210] px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#F3E2B3] transition-colors hover:border-[#D4AF37] disabled:opacity-60"
                  >
                    {pinLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      "Check"
                    )}
                  </button>
                </form>

                {pinError && (
                  <p className="text-xs text-red-300">{pinError}</p>
                )}
                {pinResult && (
                  <p className="text-xs text-[#E6DFD3]">
                    {pinResult.city}, {pinResult.state} • Estimated delivery{" "}
                    <strong className="text-[#F7F3EB]">{pinResult.eta}</strong> • COD available
                  </p>
                )}
              </div>

              {/* Clean High-Contrast 3-Tab Editorial Switcher */}
              <div className="rounded-3xl border border-white/10 bg-[#0E0D0C]/90 p-5 sm:p-6">
                <div
                  role="tablist"
                  aria-label="Product details sections"
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)] gap-1 rounded-2xl border border-white/10 bg-[#070708] p-1 sm:grid-cols-3 sm:gap-1.5"
                >
                  {PDP_TABS.map((tab) => {
                    const isActive = activeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(tab.key)}
                        className={`relative min-h-[40px] whitespace-nowrap rounded-xl px-1.5 py-2 text-[9.5px] font-medium uppercase tracking-[0.05em] transition-colors sm:px-2 sm:text-[11px] sm:tracking-[0.16em] ${
                          isActive
                            ? "text-[#F7F3EB]"
                            : "text-[#A8A095] hover:text-[#DDD6C8]"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="pdpTabIndicator"
                            transition={{
                              type: "spring",
                              stiffness: 360,
                              damping: 30,
                            }}
                            className="absolute inset-0 rounded-xl border border-[rgba(212,175,55,0.42)] bg-[rgba(212,175,55,0.14)]"
                          />
                        )}
                        <span className="relative z-10 whitespace-nowrap">
                          {tab.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5">
                  <AnimatePresence mode="wait">
                    {activeTab === "story" && (
                      <motion.div
                        key="tab-story"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-5"
                      >
                        <p className="text-[14.5px] leading-[1.68] text-[#EDE7DA] sm:text-[15px]">
                          {fragrance.story}
                        </p>
                        <div className="border-t border-white/10 pt-5">
                          <ScentEvolutionScrubber fragrance={fragrance} />
                        </div>
                      </motion.div>
                    )}

                    {activeTab === "performance" && (
                      <motion.div
                        key="tab-performance"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
                      >
                        <div className="rounded-2xl border border-white/10 bg-[#101013] p-4">
                          <p className="font-serif text-3xl font-normal text-[#F7F3EB]">
                            25%
                          </p>
                          <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                            Extrait Concentration
                          </p>
                          <p className="mt-2.5 text-[14.5px] leading-[1.62] text-[#DDD6C8]">
                            Over 2x the pure aromatic oil density of standard
                            10% EDPs.
                          </p>
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-[#101013] p-4">
                          <p className="font-serif text-3xl font-normal text-[#F7F3EB]">
                            10–12 hrs
                          </p>
                          <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                            Indian Weather Wear
                          </p>
                          <p className="mt-2.5 text-[14.5px] leading-[1.62] text-[#DDD6C8]">
                            Macerated to hold clean projection through heat and
                            humidity.
                          </p>
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-[#101013] p-4">
                          <p className="font-serif text-2xl font-normal leading-snug text-[#F7F3EB]">
                            {fragrance.badge}
                          </p>
                          <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                            Occasion & Vibe
                          </p>
                          <p className="mt-2.5 text-[14.5px] leading-[1.62] text-[#DDD6C8]">
                            {fragrance.fitSummary}
                          </p>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === "delivery" && (
                      <motion.div
                        key="tab-delivery"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#101013] px-4"
                      >
                        <div className="flex items-start gap-3.5 py-4">
                          <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#E5C468]" />
                          <div>
                            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                              Fast Pan-India Dispatch
                            </p>
                            <p className="mt-1 text-[14.5px] leading-[1.65] text-[#DDD6C8] sm:text-[15px]">
                              Ships within{" "}
                              <strong className="text-[#F7F3EB]">
                                {STORE_CONFIG.shipping.dispatchWindow}
                              </strong>
                              . Free shipping on orders{" "}
                              <span className="tabular-nums text-[#F7F3EB]">
                                {formatINR(STORE_CONFIG.shipping.freeAbove)}+
                              </span>{" "}
                              (otherwise{" "}
                              <span className="tabular-nums">
                                {formatINR(STORE_CONFIG.shipping.standardFee)}
                              </span>
                              ).
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3.5 py-4">
                          <Gift className="mt-0.5 h-5 w-5 shrink-0 text-[#E5C468]" />
                          <div>
                            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                              ₹258 Bottle Credit
                            </p>
                            <p className="mt-1 text-[14.5px] leading-[1.65] text-[#DDD6C8] sm:text-[15px]">
                              Ordered a Discovery Box? Apply your{" "}
                              <strong className="text-[#F7F3EB]">CB258</strong>{" "}
                              voucher code at checkout toward any 50ml bottle
                              (pay{" "}
                              <span className="tabular-nums text-[#F7F3EB]">
                                ₹91
                              </span>
                              ).
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3.5 py-4">
                          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#E5C468]" />
                          <div>
                            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                              7-Day Damage Protection
                            </p>
                            <p className="mt-1 text-[14.5px] leading-[1.65] text-[#DDD6C8] sm:text-[15px]">
                              Instant complimentary replacement if any bottle
                              arrives damaged or leaking in transit.
                            </p>
                          </div>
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

      <ProductLightbox
        isOpen={lightboxOpen}
        slides={slides}
        activeIndex={activeSlide}
        fragranceName={fragrance.name}
        onChangeIndex={setActiveSlide}
        onClose={() => setLightboxOpen(false)}
      />

      <ProductReviewsSection fragrance={fragrance} />
    </>
  );
}
