"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import {
  ArrowRight,
  ChevronDown,
  Gift,
  MapPin,
  Maximize2,
  MessageCircle,
  Minimize2,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import {
  BottleSize,
  FRAGRANCE_MAP,
  FRAGRANCES,
  STORE_CONFIG,
} from "@/config/storeConfig";
import { useStore } from "@/context/StoreContext";
import {
  buildWhatsAppOrderUrl,
  clampQty,
  formatINR,
  formatTraySelectionNames,
  getPriceAnchor,
  getTrayPackSpec,
  getUnitPrice,
  getUnitPriceAnchor,
} from "@/lib/pricing";
import { GiftNoteSelector } from "@/components/GiftNoteSelector";
import { CartItemThumbnail } from "@/components/CartItemThumbnail";
import { SavedAddressEditor } from "@/components/SavedAddressEditor";

export function BagDrawer() {
  const {
    cart,
    totals,
    bagOpen,
    setBagOpen,
    setCheckoutOpen,
    addItemImmediate,
    updateItemQty,
    switchItemSize,
    removeItem,
    appliedCouponCode,
    applyCoupon,
    removeCoupon,
    activeAvailableVoucher,
    giftNote,
    selectedAddress,
  } = useStore();

  const [isExpanded, setIsExpanded] = useState(false);
  const [addressDrawerOpen, setAddressDrawerOpen] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!bagOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setBagOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bagOpen, setBagOpen]);

  const progressPct = Math.min(
    100,
    Math.round((totals.subtotal / STORE_CONFIG.shipping.freeAbove) * 100)
  );

  const normalizedAppliedCode = appliedCouponCode?.trim().toUpperCase() ?? null;
  const canShowOneTapCashback =
    Boolean(activeAvailableVoucher) &&
    totals.has50ml &&
    normalizedAppliedCode !== activeAvailableVoucher?.code.trim().toUpperCase();

  const totalOrderSavings = totals.directDiscount + totals.promoDiscount;

  const whatsappUrl = useMemo(
    () =>
      buildWhatsAppOrderUrl({
        items: cart,
        totals,
        giftNote,
        delivery: selectedAddress,
      }),
    [cart, totals, giftNote, selectedAddress]
  );

  const recommendedScents = useMemo(() => {
    const inCartSingles = new Set(
      cart
        .filter((i) => i.kind === "single")
        .map((i) => i.id)
    );
    return FRAGRANCES.filter((f) => !inCartSingles.has(f.id)).slice(0, 3);
  }, [cart]);

  const signatureQuickScent = FRAGRANCES[0];
  const signaturePriceAnchor = getPriceAnchor("50ml");

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(couponInput);
    if (!res.ok) {
      setCouponFeedback(res.error ?? "Unable to apply code.");
      return;
    }
    setCouponFeedback(null);
    setCouponInput("");
  };

  const closeBag = () => {
    setBagOpen(false);
    setIsExpanded(false);
    setAddressDrawerOpen(false);
  };

  const renderPromoBlock = () => (
    <div className="rounded-2xl border border-[rgba(212,175,55,0.18)] bg-[#070708]/80 p-3.5">
      {totals.appliedCouponCode ? (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#F3E2B3]">
            <Tag className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>
              Applied{" "}
              <strong className="tracking-wider">
                {totals.appliedCouponCode}
              </strong>{" "}
              <span className="tabular-nums">
                (-{formatINR(totals.promoDiscount)})
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              removeCoupon();
              setCouponFeedback(null);
            }}
            className="text-xs text-[#A8A095] hover:text-[#F7F3EB]"
          >
            Remove
          </button>
        </div>
      ) : (
        <form onSubmit={handleApplyCoupon} className="flex gap-2">
          <input
            type="text"
            value={couponInput}
            onChange={(e) => {
              setCouponInput(e.target.value);
              setCouponFeedback(null);
            }}
            placeholder="Promo or CB258 credit code"
            className="min-w-0 flex-1 rounded-lg border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#A8A095] focus:border-[#D4AF37] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg border border-[rgba(212,175,55,0.35)] bg-[#141210] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3E2B3] transition-colors hover:border-[#D4AF37]"
          >
            Apply
          </button>
        </form>
      )}

      {(couponFeedback || totals.couponError) && (
        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#F3E2B3]/90">
          <p>{couponFeedback || totals.couponError}</p>
          {appliedCouponCode && !totals.appliedCouponCode && (
            <button
              type="button"
              onClick={() => {
                removeCoupon();
                setCouponFeedback(null);
              }}
              className="shrink-0 text-[#A8A095] underline-offset-2 hover:text-[#F7F3EB] hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );

  const renderOneTapVoucher = () =>
    canShowOneTapCashback &&
    activeAvailableVoucher && (
      <button
        type="button"
        onClick={() => {
          const res = applyCoupon(activeAvailableVoucher.code);
          setCouponFeedback(res.ok ? null : res.error ?? null);
        }}
        className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[#D4AF37] bg-gradient-to-r from-[#241D11] via-[#17130D] to-[#241D11] px-4 py-3 text-left transition-transform hover:scale-[1.01]"
      >
        <div className="flex items-center gap-2.5">
          <Gift className="h-4 w-4 shrink-0 text-[#F3E2B3]" />
          <div>
            <p className="tabular-nums text-xs font-semibold text-[#F3E2B3]">
              Apply ₹258 Bottle Credit
            </p>
            <p className="text-[11px] tracking-wide text-[#DDD6C8]">
              {totals.appliedCouponCode === STORE_CONFIG.coupons.demoPromoCode
                ? `Voucher ${activeAvailableVoucher.code} (replaces ${STORE_CONFIG.coupons.demoPromoCode})`
                : `Voucher ${activeAvailableVoucher.code} from your Discovery Tray`}
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-[#D4AF37] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#070708]">
          Apply
        </span>
      </button>
    );

  const renderCartItems = (spacious: boolean) => (
    <div className={spacious ? "space-y-4" : "space-y-3"}>
      {cart.map((item) => {
        const unitAnchor = getUnitPriceAnchor(item);
        const unitPrice = getUnitPrice(item);
        const safeQty = clampQty(item.qty);
        const lineTotal = unitPrice * safeQty;
        const lineMrp = unitAnchor.mrp * safeQty;
        const lineSavings = Math.max(0, lineMrp - lineTotal);

        if (item.kind === "duo") {
          const spec = getTrayPackSpec(item.size);
          return (
            <div
              key={item.key}
              className="rounded-2xl border border-[rgba(212,175,55,0.24)] bg-[#141210]/90 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <CartItemThumbnail item={item} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#E5C468]">
                      {item.size === "duo"
                        ? "100% Cashback Eligible"
                        : "₹258 Bottle Credit Eligible"}
                    </p>
                    <h3 className="mt-0.5 truncate font-serif text-lg text-[#F7F3EB]">
                      {spec.cartTitle}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#DDD6C8]">
                      {formatTraySelectionNames(item.duoSelection, true)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.key)}
                  aria-label={`Remove ${spec.cartTitle}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#A8A095] transition-colors hover:text-[#F7F3EB]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center rounded-full border border-[rgba(212,175,55,0.22)] bg-[#070708]">
                  <button
                    type="button"
                    onClick={() => updateItemQty(item.key, safeQty - 1)}
                    disabled={safeQty <= 1}
                    aria-label="Decrease quantity"
                    className="p-2 text-[#A8A095] hover:text-[#F7F3EB] disabled:opacity-35"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="tabular-nums min-w-6 text-center text-xs font-medium text-[#F7F3EB]">
                    {safeQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateItemQty(item.key, safeQty + 1)}
                    disabled={safeQty >= 10}
                    aria-label="Increase quantity"
                    className="p-2 text-[#A8A095] hover:text-[#F7F3EB] disabled:opacity-35"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                <div className="tabular-nums flex items-baseline gap-2">
                  {spacious && lineSavings > 0 && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                      Save {formatINR(lineSavings)}
                    </span>
                  )}
                  <span className="text-xs text-[#A8A095] line-through">
                    {formatINR(lineMrp)}
                  </span>
                  <p className="font-serif text-lg text-[#F3E2B3]">
                    {formatINR(lineTotal)}
                  </p>
                </div>
              </div>
            </div>
          );
        }

        const scent = FRAGRANCE_MAP[item.id];
        return (
          <div
            key={item.key}
            className="rounded-2xl border border-[rgba(212,175,55,0.18)] bg-[#141210]/85 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <CartItemThumbnail item={item} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-serif text-lg text-[#F7F3EB]">
                    {scent.name}
                  </h3>
                  <p className="text-xs text-[#DDD6C8]">
                    {scent.shortVibe} • {item.size}
                  </p>
                  {spacious && item.size === "10ml" && (
                    <button
                      type="button"
                      onClick={() => switchItemSize(item.key, "50ml")}
                      className="tabular-nums mt-1.5 inline-flex items-center gap-1 rounded-full border border-[rgba(212,175,55,0.4)] bg-[#D4AF37]/12 px-2.5 py-0.5 text-[10px] font-medium text-[#F3E2B3] transition-colors hover:bg-[#D4AF37] hover:text-[#070708]"
                    >
                      Upgrade to 50ml • {formatINR(STORE_CONFIG.pricing["50ml"])}
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => removeItem(item.key)}
                aria-label={`Remove ${scent.name}`}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#A8A095] transition-colors hover:text-[#F7F3EB]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-full border border-[rgba(212,175,55,0.2)] bg-[#070708] p-0.5">
                {(["50ml", "10ml"] as BottleSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => switchItemSize(item.key, sz)}
                    className={`tabular-nums rounded-full px-2.5 py-1 text-[10px] font-medium transition-colors ${
                      item.size === sz
                        ? "bg-[#D4AF37] text-[#070708]"
                        : "text-[#A8A095] hover:text-[#F7F3EB]"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="inline-flex items-center rounded-full border border-[rgba(212,175,55,0.22)] bg-[#070708]">
                  <button
                    type="button"
                    onClick={() => updateItemQty(item.key, safeQty - 1)}
                    disabled={safeQty <= 1}
                    aria-label="Decrease quantity"
                    className="p-1.5 text-[#A8A095] hover:text-[#F7F3EB] disabled:opacity-35"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="tabular-nums min-w-5 text-center text-xs font-medium text-[#F7F3EB]">
                    {safeQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateItemQty(item.key, safeQty + 1)}
                    disabled={safeQty >= 10}
                    aria-label="Increase quantity"
                    className="p-1.5 text-[#A8A095] hover:text-[#F7F3EB] disabled:opacity-35"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                <div className="tabular-nums flex items-baseline gap-1.5">
                  {spacious && lineSavings > 0 && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                      Save {formatINR(lineSavings)}
                    </span>
                  )}
                  <span className="text-xs text-[#A8A095] line-through">
                    {formatINR(lineMrp)}
                  </span>
                  <p className="font-serif text-lg text-[#F3E2B3]">
                    {formatINR(lineTotal)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderEmptyState = () => (
    <div className="flex h-full flex-col items-center justify-center py-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[rgba(212,175,55,0.28)] bg-[#141210]">
        <ShoppingBag className="h-6 w-6 text-[#D4AF37]" />
      </div>
      <h3 className="mt-4 font-serif text-2xl text-[#F7F3EB]">
        Your bag awaits its first signature
      </h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#DDD6C8]">
        Start with our Discovery Duo for ₹258 cashback or add a signature 50ml
        bottle right here.
      </p>

      {/* 2 Crisp 1-Tap Quick-Add Cards */}
      <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            closeBag();
            document
              .getElementById("discovery")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="flex flex-col justify-between rounded-2xl border border-[rgba(212,175,55,0.34)] bg-[#141210] p-4 text-left transition-colors hover:border-[#D4AF37]"
        >
          <div>
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
              100% Cashback Trial
            </span>
            <p className="mt-1 font-serif text-xl text-[#F7F3EB]">
              Try 2 Testers •{" "}
              <span className="tabular-nums text-[#E5C468]">
                {formatINR(STORE_CONFIG.pricing.duo)}
              </span>
            </p>
            <p className="mt-1 text-xs text-[#DDD6C8]">
              Includes ₹258 credit toward any 50ml Extrait bottle.
            </p>
          </div>
          <span className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3E2B3]">
            Build Your Duo <ArrowRight className="h-3.5 w-3.5 text-[#D4AF37]" />
          </span>
        </button>

        <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#141210] p-4 text-left">
          <div className="flex items-center gap-3">
            <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-[rgba(212,175,55,0.28)] bg-[#070708]">
              <Image
                src={signatureQuickScent.heroImage}
                alt={signatureQuickScent.name}
                fill
                loading="lazy"
                decoding="async"
                sizes="48px"
                className="scale-[1.1] object-cover"
              />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                House Bestseller
              </span>
              <p className="truncate font-serif text-xl text-[#F7F3EB]">
                {signatureQuickScent.name} 50ml
              </p>
              <p className="tabular-nums text-xs text-[#DDD6C8]">
                <span className="mr-1.5 text-[#A8A095] line-through">
                  {formatINR(signaturePriceAnchor.mrp)}
                </span>
                <span className="font-semibold text-[#F3E2B3]">
                  {formatINR(signaturePriceAnchor.price)}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              addItemImmediate({
                item: {
                  kind: "single",
                  id: signatureQuickScent.id,
                  size: "50ml",
                },
                scentLabel: signatureQuickScent.name,
                sizeLabel: "50ml",
                imageSrc: signatureQuickScent.heroImage,
              })
            }
            className="gold-button mt-3 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            ADD 50ML TO BAG
          </button>
        </div>
      </div>
    </div>
  );

  const renderSummaryActions = (spacious: boolean) => (
    <div
      className={
        spacious
          ? "space-y-4"
          : "space-y-3 border-t border-[rgba(212,175,55,0.18)] bg-[#070708]/95 px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      }
    >
      <div className="space-y-2 text-xs">
        {spacious && (
          <>
            <div className="flex justify-between text-[#DDD6C8]">
              <span>Bag MRP Total</span>
              <span className="tabular-nums text-[#F7F3EB]">
                {formatINR(totals.mrpSubtotal)}
              </span>
            </div>
            {totals.directDiscount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Direct Store Discount</span>
                <span className="tabular-nums">
                  -{formatINR(totals.directDiscount)}
                </span>
              </div>
            )}
          </>
        )}

        {!spacious && (
          <div className="flex justify-between text-[#DDD6C8]">
            <span>Subtotal</span>
            <span className="tabular-nums text-[#F7F3EB]">
              {formatINR(totals.subtotal)}
            </span>
          </div>
        )}

        {totals.promoDiscount > 0 && (
          <div className="flex justify-between text-[#E5C468]">
            <span>Discount ({totals.appliedCouponCode})</span>
            <span className="tabular-nums">
              -{formatINR(totals.promoDiscount)}
            </span>
          </div>
        )}

        <div className="flex justify-between text-[#DDD6C8]">
          <span>Delivery</span>
          <span className="tabular-nums font-medium text-[#F7F3EB]">
            {totals.shippingFee === 0 ? "FREE" : formatINR(totals.shippingFee)}
          </span>
        </div>

        <div className="flex items-baseline justify-between border-t border-[rgba(212,175,55,0.16)] pt-2.5 text-sm font-medium text-[#F7F3EB]">
          <span>{spacious ? "Total Payable" : "Estimated Total"}</span>
          <span
            className={`tabular-nums font-serif text-[#F3E2B3] ${
              spacious ? "text-2xl" : "text-xl"
            }`}
          >
            {formatINR(totals.total)}
          </span>
        </div>

        {spacious && totalOrderSavings > 0 && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/35 px-3 py-2 text-center text-xs font-medium text-emerald-300">
            <span className="tabular-nums">
              You save {formatINR(totalOrderSavings)} on this order
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          setBagOpen(false);
          setIsExpanded(false);
          setCheckoutOpen(true);
        }}
        className="gold-button flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-semibold uppercase tracking-[0.2em]"
      >
        PROCEED TO CHECKOUT
        <ArrowRight className="h-4 w-4" />
      </button>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-[rgba(212,175,55,0.28)] bg-transparent py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#DDD6C8] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
      >
        <MessageCircle className="h-3.5 w-3.5 text-[#D4AF37]" />
        ORDER ON WHATSAPP
      </a>
    </div>
  );

  return (
    <AnimatePresence>
      {bagOpen && (
        <div
          className={`fixed inset-0 z-50 flex ${
            isExpanded ? "items-center justify-center sm:p-5 lg:p-8" : "justify-end"
          }`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeBag}
            className="fixed inset-0 bg-black/78 backdrop-blur-sm"
          />

          <motion.aside
            layout
            initial={isExpanded ? { opacity: 0, scale: 0.97 } : { x: "100%" }}
            animate={isExpanded ? { opacity: 1, scale: 1, x: 0 } : { x: 0, scale: 1, opacity: 1 }}
            exit={isExpanded ? { opacity: 0, scale: 0.97 } : { x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            aria-label="Shopping bag drawer"
            className={`relative z-10 flex flex-col border-[rgba(212,175,55,0.24)] bg-[#0E0D0C]/96 backdrop-blur-2xl ${
              isExpanded
                ? "h-full w-full overflow-hidden md:h-[min(90vh,860px)] md:max-w-[1120px] md:rounded-3xl md:border md:shadow-[0_32px_90px_rgba(0,0,0,0.92)]"
                : "h-full w-full max-w-[460px] border-l"
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[rgba(212,175,55,0.16)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 text-[#D4AF37]" />
                <h2 className="font-serif text-2xl text-[#F7F3EB]">Your Bag</h2>
                <span className="tabular-nums rounded-full border border-[rgba(212,175,55,0.24)] px-2.5 py-0.5 text-[11px] text-[#F3E2B3]">
                  {totals.itemCount}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  aria-label={
                    isExpanded ? "Collapse to Sidebar" : "Expand Full View"
                  }
                  title={isExpanded ? "Collapse to Sidebar" : "Expand Full View"}
                  className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-[rgba(212,175,55,0.26)] bg-[#141210] px-3 text-[10px] font-medium uppercase tracking-[0.14em] text-[#DDD6C8] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB] md:inline-flex"
                >
                  {isExpanded ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                      <span>Sidebar</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                      <span>Expand</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={closeBag}
                  aria-label="Close shopping bag"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(212,175,55,0.22)] text-[#A8A095] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Dynamic Free Shipping Progress Bar */}
            <div className="border-b border-[rgba(212,175,55,0.14)] bg-[#070708]/75 px-5 py-3">
              <div className="flex items-center gap-2 text-xs">
                <Truck className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                {totals.freeShippingUnlocked ? (
                  <p className="font-medium text-[#F3E2B3]">
                    Complimentary Pan-India Shipping Unlocked
                  </p>
                ) : (
                  <p className="text-[#DDD6C8]">
                    Add{" "}
                    <span className="tabular-nums font-semibold text-[#F7F3EB]">
                      {formatINR(totals.amountToFreeShipping)}
                    </span>{" "}
                    more for complimentary pan-India shipping
                  </p>
                )}
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1C1A17]">
                <div
                  style={{ width: `${progressPct}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#9A7422] via-[#D4AF37] to-[#F3E2B3] transition-all duration-300"
                />
              </div>
            </div>

            {cart.length === 0 ? (
              <div className="flex-1 overflow-y-auto px-5 py-6">
                {renderEmptyState()}
              </div>
            ) : isExpanded ? (
              /* EXPANDED 2-COLUMN FULL VIEW (md/lg desktop & tablet) */
              <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
                {/* Left Column: Addresses + Selected Scents + Complete Your Wardrobe */}
                <div className="space-y-6 overflow-y-auto p-6 lg:col-span-7">
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                        <MapPin className="h-3.5 w-3.5" />
                        Saved Delivery Addresses
                      </p>
                      {selectedAddress && (
                        <span className="text-xs text-[#DDD6C8]">
                          Active: {selectedAddress.label} ({selectedAddress.pincode})
                        </span>
                      )}
                    </div>
                    <SavedAddressEditor mode="expanded" />
                  </div>

                  <div>
                    <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                      Your Selected Scents ({totals.itemCount})
                    </p>
                    {renderCartItems(true)}
                  </div>

                  {recommendedScents.length > 0 && (
                    <div>
                      <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                        Complete Your Wardrobe
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {recommendedScents.map((scent) => (
                          <div
                            key={scent.id}
                            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#141210] p-3"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-[rgba(212,175,55,0.24)] bg-[#070708]">
                                <Image
                                  src={scent.heroImage}
                                  alt={scent.name}
                                  fill
                                  loading="lazy"
                                  decoding="async"
                                  sizes="40px"
                                  className="scale-[1.1] object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-serif text-base text-[#F7F3EB]">
                                  {scent.name}
                                </p>
                                <p className="truncate text-[10px] text-[#A8A095]">
                                  {scent.shortVibe}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                addItemImmediate({
                                  item: {
                                    kind: "single",
                                    id: scent.id,
                                    size: "50ml",
                                  },
                                  scentLabel: scent.name,
                                  sizeLabel: "50ml",
                                  imageSrc: scent.heroImage,
                                })
                              }
                              className="tabular-nums mt-3 inline-flex min-h-[34px] w-full items-center justify-center rounded-full border border-[rgba(212,175,55,0.35)] bg-[#070708] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#F3E2B3] transition-colors hover:bg-[#D4AF37] hover:text-[#070708]"
                            >
                              + ADD ({formatINR(STORE_CONFIG.pricing["50ml"])})
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column: Sticky Price Details, Promo, Gift Note & Actions */}
                <div className="overflow-y-auto border-t border-[rgba(212,175,55,0.16)] bg-[#070708]/95 p-6 lg:col-span-5 lg:border-l lg:border-t-0">
                  <div className="space-y-4">
                    <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                      Price Details & Order Summary
                    </p>
                    {renderOneTapVoucher()}
                    {renderPromoBlock()}
                    <GiftNoteSelector />
                    <div className="border-t border-[rgba(212,175,55,0.16)] pt-4">
                      {renderSummaryActions(true)}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* DEFAULT SLEEK SIDEBAR MODE */
              <>
                <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                  {/* Compact Collapsible Delivery Address Strip */}
                  <div className="rounded-2xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/80">
                    <button
                      type="button"
                      onClick={() => setAddressDrawerOpen((o) => !o)}
                      aria-expanded={addressDrawerOpen}
                      className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
                    >
                      <div className="flex min-w-0 items-center gap-2 text-xs">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                        {selectedAddress ? (
                          <p className="truncate text-[#DDD6C8]">
                            Deliver to:{" "}
                            <strong className="text-[#F7F3EB]">
                              {selectedAddress.fullName}
                            </strong>
                            , {selectedAddress.city} -{" "}
                            <span className="tabular-nums">
                              {selectedAddress.pincode}
                            </span>
                          </p>
                        ) : (
                          <p className="text-[#E5C468]">
                            + Add Delivery Address (Optional)
                          </p>
                        )}
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#D4AF37]">
                        {selectedAddress ? "Change" : ""}
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${
                            addressDrawerOpen ? "rotate-180" : ""
                          }`}
                        />
                      </span>
                    </button>

                    {addressDrawerOpen && (
                      <div className="border-t border-[rgba(212,175,55,0.14)] p-3.5">
                        <SavedAddressEditor
                          mode="compact"
                          onDone={() => setAddressDrawerOpen(false)}
                        />
                      </div>
                    )}
                  </div>

                  {renderCartItems(false)}
                  {renderOneTapVoucher()}
                  <GiftNoteSelector />
                  {renderPromoBlock()}
                </div>

                {renderSummaryActions(false)}
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
