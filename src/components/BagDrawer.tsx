"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Gift,
  MessageCircle,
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
  STORE_CONFIG,
} from "@/config/storeConfig";
import { useStore } from "@/context/StoreContext";
import {
  formatINR,
  formatTraySelectionNames,
  getTrayPackSpec,
  getUnitPrice,
  getUnitPriceAnchor,
} from "@/lib/pricing";
import { GiftNoteSelector } from "@/components/GiftNoteSelector";
import { CartItemThumbnail } from "@/components/CartItemThumbnail";

export function BagDrawer() {
  const {
    cart,
    totals,
    bagOpen,
    setBagOpen,
    setCheckoutOpen,
    updateItemQty,
    switchItemSize,
    removeItem,
    appliedCouponCode,
    applyCoupon,
    removeCoupon,
    activeAvailableVoucher,
    giftNote,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  const progressPct = Math.min(
    100,
    Math.round((totals.subtotal / STORE_CONFIG.shipping.freeAbove) * 100)
  );

  const canShowOneTapCashback =
    Boolean(activeAvailableVoucher) &&
    totals.has50ml &&
    appliedCouponCode !== activeAvailableVoucher?.code;

  const whatsappUrl = useMemo(() => {
    const lines = cart.map((item) => {
      if (item.kind === "duo") {
        const spec = getTrayPackSpec(item.size);
        return `- ${spec.cartTitle} (${formatTraySelectionNames(
          item.duoSelection
        )}) x${item.qty} = ${formatINR(getUnitPrice(item) * item.qty)}`;
      }
      const scent = FRAGRANCE_MAP[item.id];
      return `- ${scent.name} (${item.size}) x${item.qty} = ${formatINR(
        getUnitPrice(item) * item.qty
      )}`;
    });

    const discountLine =
      totals.promoDiscount > 0
        ? `\nCode (${totals.appliedCouponCode}): -${formatINR(
            totals.promoDiscount
          )}`
        : "";
    const shippingLine = `\nShipping: ${
      totals.shippingFee === 0
        ? "Complimentary"
        : formatINR(totals.shippingFee)
    }`;
    const giftLine =
      giftNote.enabled &&
      (giftNote.recipientName.trim() || giftNote.message.trim())
        ? `\nComplimentary Gift Note:\nTo: ${
            giftNote.recipientName.trim() || "Recipient"
          }\nNote: "${giftNote.message.trim()}"`
        : "";

    const message = `Hello AROMANIA Concierge, I would like to place an order:\n${lines.join(
      "\n"
    )}${discountLine}${shippingLine}${giftLine}\nTotal Payable: ${formatINR(
      totals.total
    )}`;

    return `https://wa.me/${
      STORE_CONFIG.brand.whatsappNumber
    }?text=${encodeURIComponent(message)}`;
  }, [cart, totals, giftNote]);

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

  return (
    <AnimatePresence>
      {bagOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setBagOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            aria-label="Shopping bag drawer"
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[rgba(212,175,55,0.22)] bg-[#0E0D0C]/95 backdrop-blur-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[rgba(212,175,55,0.16)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 text-[#D4AF37]" />
                <h2 className="font-serif text-2xl text-[#F7F3EB]">
                  Your Bag
                </h2>
                <span className="tabular-nums rounded-full border border-[rgba(212,175,55,0.24)] px-2 py-0.5 text-[11px] text-[#F3E2B3]">
                  {totals.itemCount}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label="Close shopping bag"
                className="rounded-full border border-[rgba(212,175,55,0.22)] p-2 text-[#9E968A] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Dynamic Free Shipping Progress Bar */}
            <div className="border-b border-[rgba(212,175,55,0.14)] bg-[#070708]/70 px-5 py-3.5">
              <div className="flex items-center gap-2 text-xs">
                <Truck className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                {totals.freeShippingUnlocked ? (
                  <p className="font-medium text-[#F3E2B3]">
                    Complimentary Pan-India Shipping Applied
                  </p>
                ) : (
                  <p className="text-[#9E968A]">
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

            {/* Items & Promo Area */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[rgba(212,175,55,0.25)] bg-[#141210]">
                    <ShoppingBag className="h-6 w-6 text-[#D4AF37]" />
                  </div>
                  <p className="mt-4 font-serif text-2xl text-[#F7F3EB]">
                    Your bag awaits its first signature
                  </p>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#9E968A]">
                    Discover the Vault or build a Discovery Tray (from ₹258) to
                    earn a ₹258 credit toward any 50ml bottle.
                  </p>
                </div>
              ) : (
                <>
                  {cart.map((item) => {
                    const unitAnchor = getUnitPriceAnchor(item);
                    const unitPrice = getUnitPrice(item);
                    const lineTotal = unitPrice * item.qty;
                    const lineMrp = unitAnchor.mrp * item.qty;

                    if (item.kind === "duo") {
                      const spec = getTrayPackSpec(item.size);
                      return (
                        <div
                          key={item.key}
                          className="rounded-2xl border border-[rgba(212,175,55,0.24)] bg-[#141210]/90 p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              <CartItemThumbnail item={item} />
                              <div className="min-w-0 flex-1">
                                <p className="text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                                  {item.size === "duo"
                                    ? "100% Cashback Eligible"
                                    : "₹258 Bottle Credit Eligible"}
                                </p>
                                <h3 className="mt-0.5 truncate font-serif text-lg text-[#F7F3EB]">
                                  {spec.cartTitle}
                                </h3>
                                <p className="mt-0.5 text-xs text-[#9E968A]">
                                  {formatTraySelectionNames(
                                    item.duoSelection,
                                    true
                                  )}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.key)}
                              aria-label={`Remove ${spec.cartTitle}`}
                              className="rounded-full p-2 text-[#9E968A] transition-colors hover:text-[#F7F3EB]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="mt-3.5 flex items-center justify-between">
                            <div className="inline-flex items-center rounded-full border border-[rgba(212,175,55,0.22)] bg-[#070708]">
                              <button
                                type="button"
                                onClick={() =>
                                  updateItemQty(item.key, item.qty - 1)
                                }
                                disabled={item.qty <= 1}
                                aria-label="Decrease quantity"
                                className="p-2 text-[#9E968A] hover:text-[#F7F3EB] disabled:opacity-35"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="tabular-nums min-w-6 text-center text-xs font-medium text-[#F7F3EB]">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateItemQty(item.key, item.qty + 1)
                                }
                                disabled={item.qty >= 10}
                                aria-label="Increase quantity"
                                className="p-2 text-[#9E968A] hover:text-[#F7F3EB] disabled:opacity-35"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <div className="tabular-nums flex items-baseline gap-1.5">
                              <span className="text-xs text-[#9E968A] line-through">
                                {formatINR(lineMrp)}
                              </span>
                              <p className="font-serif text-lg text-[#F3E2B3]">
                                {formatINR(lineTotal)}
                              </p>
                              <span className="text-[10px] font-medium text-emerald-400/90">
                                {unitAnchor.discountText}
                              </span>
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
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <CartItemThumbnail item={item} />
                            <div className="min-w-0 flex-1">
                              <h3 className="truncate font-serif text-lg text-[#F7F3EB]">
                                {scent.name}
                              </h3>
                              <p className="text-[11px] text-[#9E968A]">
                                {scent.shortVibe} • {item.size}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            aria-label={`Remove ${scent.name}`}
                            className="rounded-full p-1.5 text-[#9E968A] transition-colors hover:text-[#F7F3EB]"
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
                                    : "text-[#9E968A] hover:text-[#F7F3EB]"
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
                                onClick={() =>
                                  updateItemQty(item.key, item.qty - 1)
                                }
                                disabled={item.qty <= 1}
                                aria-label="Decrease quantity"
                                className="p-1.5 text-[#9E968A] hover:text-[#F7F3EB] disabled:opacity-35"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="tabular-nums min-w-5 text-center text-xs font-medium text-[#F7F3EB]">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateItemQty(item.key, item.qty + 1)
                                }
                                disabled={item.qty >= 10}
                                aria-label="Increase quantity"
                                className="p-1.5 text-[#9E968A] hover:text-[#F7F3EB] disabled:opacity-35"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <div className="tabular-nums flex items-baseline gap-1.5">
                              <span className="text-xs text-[#9E968A] line-through">
                                {formatINR(lineMrp)}
                              </span>
                              <p className="font-serif text-lg text-[#F3E2B3]">
                                {formatINR(lineTotal)}
                              </p>
                              <span className="text-[10px] font-medium text-emerald-400/90">
                                {unitAnchor.discountText}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Automatic 1-Tap Cashback Voucher Pill */}
                  {canShowOneTapCashback && activeAvailableVoucher && (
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
                          <p className="text-xs font-semibold text-[#F3E2B3]">
                            Apply ₹258 Cashback
                          </p>
                          <p className="text-[10px] tracking-wider text-[#9E968A]">
                            Voucher {activeAvailableVoucher.code} earned from
                            your Discovery Tray
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#D4AF37] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#070708]">
                        Apply
                      </span>
                    </button>
                  )}

                  {/* WOW Feature #2 — Complimentary Gold-Foil Gift Note */}
                  <GiftNoteSelector />

                  {/* Promo / Cashback Input */}
                  <div className="rounded-2xl border border-[rgba(212,175,55,0.16)] bg-[#070708]/75 p-3.5">
                    {totals.appliedCouponCode ? (
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-[#F3E2B3]">
                          <Tag className="h-3.5 w-3.5 text-[#D4AF37]" />
                          <span>
                            Applied{" "}
                            <strong className="tracking-wider">
                              {totals.appliedCouponCode}
                            </strong>{" "}
                            (-{formatINR(totals.promoDiscount)})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            removeCoupon();
                            setCouponFeedback(null);
                          }}
                          className="text-[11px] text-[#9E968A] hover:text-[#F7F3EB]"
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
                          placeholder="Promo or voucher code"
                          className="min-w-0 flex-1 rounded-lg border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#9E968A]/65 focus:border-[#D4AF37] focus:outline-none"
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
                      <p className="mt-2 text-[11px] text-[#F3E2B3]/90">
                        {couponFeedback || totals.couponError}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Footer Summary & CTAs */}
            {cart.length > 0 && (
              <div className="space-y-3 border-t border-[rgba(212,175,55,0.18)] bg-[#070708]/95 px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#9E968A]">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-[#F7F3EB]">
                      {formatINR(totals.subtotal)}
                    </span>
                  </div>
                  {totals.promoDiscount > 0 && (
                    <div className="flex justify-between text-[#D4AF37]">
                      <span>Discount ({totals.appliedCouponCode})</span>
                      <span className="tabular-nums">
                        -{formatINR(totals.promoDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#9E968A]">
                    <span>Shipping</span>
                    <span className="tabular-nums text-[#F7F3EB]">
                      {totals.shippingFee === 0
                        ? "Complimentary"
                        : formatINR(totals.shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[rgba(212,175,55,0.14)] pt-2 text-sm font-medium text-[#F7F3EB]">
                    <span>Estimated Total</span>
                    <span className="tabular-nums font-serif text-xl text-[#F3E2B3]">
                      {formatINR(totals.total)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setBagOpen(false);
                    setCheckoutOpen(true);
                  }}
                  className="gold-button flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-semibold uppercase tracking-[0.2em]"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[rgba(212,175,55,0.22)] bg-transparent py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#9E968A] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Or Complete Order on WhatsApp
                </a>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
