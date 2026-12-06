"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Gift,
  Loader2,
  MapPin,
  MessageCircle,
  RotateCw,
  ShieldCheck,
  Smartphone,
  Truck,
  X,
} from "lucide-react";
import { FRAGRANCE_MAP, STORE_CONFIG } from "@/config/storeConfig";
import { SavedAddress, useStore } from "@/context/StoreContext";
import {
  buildWhatsAppOrderUrl,
  clampQty,
  formatINR,
  formatTraySelectionNames,
  getTrayPackSpec,
  getUnitPrice,
  PaymentMethod,
} from "@/lib/pricing";
import { PincodeLookupResult } from "@/lib/pincodeFallback";
import { CardTier, InteractiveCard3D } from "@/components/InteractiveCard3D";
import { GiftNoteSelector } from "@/components/GiftNoteSelector";
import { CartItemThumbnail } from "@/components/CartItemThumbnail";

type CheckoutStep = "shipping" | "payment" | "confirmed";

interface ConfirmedOrderState {
  orderId: string;
  eta: string;
  paymentMethod: PaymentMethod;
  total: number;
  issuedVoucher: string | null;
  issuedVoucherIsFullCashback: boolean;
  demoMode: boolean;
  summaryText: string;
  giftSummary: string | null;
  whatsappReceiptUrl: string;
}

const UPI_APPS = ["GPay", "PhonePe", "Paytm", "BHIM"] as const;

export function CheckoutModal() {
  const { checkoutOpen, selectedAddress } = useStore();
  return (
    <AnimatePresence>
      {checkoutOpen && <CheckoutModalBody initialAddress={selectedAddress} />}
    </AnimatePresence>
  );
}

function CheckoutModalBody({
  initialAddress,
}: {
  initialAddress: SavedAddress | null;
}) {
  const {
    cart,
    vouchers,
    totals,
    giftNote,
    clearGiftNote,
    setCheckoutOpen,
    computeTotalsForMethod,
    clearCart,
    issueCashbackVoucher,
    markVoucherUsed,
    savedAddresses,
    selectedAddress,
    selectAddress,
  } = useStore();

  const [step, setStep] = useState<CheckoutStep>("shipping");

  // Step 1: Shipping fields (auto-seeded cleanly from active Saved Address)
  const [fullName, setFullName] = useState(() => initialAddress?.fullName ?? "");
  const [mobile, setMobile] = useState(() => initialAddress?.phone ?? "");
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState(() => initialAddress?.pincode ?? "");
  const [city, setCity] = useState(() => initialAddress?.city ?? "");
  const [stateName, setStateName] = useState(() => initialAddress?.state ?? "");
  const [address, setAddress] = useState(() => initialAddress?.addressLine ?? "");
  const [pinLookup, setPinLookup] = useState<PincodeLookupResult | null>(null);
  const [pinLoading, setPinLoading] = useState(false);
  const [shippingError, setShippingError] = useState<string | null>(null);

  // Step 2: Payment tabs
  const [paymentTab, setPaymentTab] = useState<PaymentMethod>("card");
  const [cardTier, setCardTier] = useState<CardTier>("credit");
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [cardFlipped, setCardFlipped] = useState(false);

  const [selectedUpiApp, setSelectedUpiApp] = useState<string>("GPay");
  const [upiId, setUpiId] = useState("");

  // COD OTP verification
  const [codOtpPhase, setCodOtpPhase] = useState(false);
  const [codOtpInput, setCodOtpInput] = useState("");
  const [codOtpToken, setCodOtpToken] = useState("");
  const [codOtpHint, setCodOtpHint] = useState<string | null>(null);

  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const activeIdempotencyKeyRef = useRef<string | null>(null);

  // Step 3: Confirmed state
  const [confirmed, setConfirmed] = useState<ConfirmedOrderState | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const activeTotals = computeTotalsForMethod(paymentTab);
  const upiSavingsPreview = computeTotalsForMethod("upi").upiDiscount;

  const whatsappCheckoutUrl = useMemo(
    () =>
      buildWhatsAppOrderUrl({
        items: cart,
        totals: step === "payment" ? activeTotals : totals,
        giftNote,
        paymentMethod: step === "payment" ? paymentTab : undefined,
        delivery: {
          fullName,
          mobile,
          address,
          city,
          state: stateName,
          pin,
        },
      }),
    [
      cart,
      step,
      activeTotals,
      totals,
      giftNote,
      paymentTab,
      fullName,
      mobile,
      address,
      city,
      stateName,
      pin,
    ]
  );

  // Live Indian PIN Code Lookup on 6 digits
  useEffect(() => {
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      return;
    }

    let cancelled = false;

    fetch(`/api/pincode/${pin}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PincodeLookupResult | null) => {
        if (cancelled || !data) return;
        setPinLookup(data);
        setCity(data.city);
        setStateName(data.state);
      })
      .catch(() => {
        // Ignore transient lookup error
      })
      .finally(() => {
        if (!cancelled) setPinLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pin]);

  const getOrCreateIdempotencyKey = () => {
    if (!activeIdempotencyKeyRef.current) {
      const uuid =
        typeof globalThis.crypto?.randomUUID === "function"
          ? globalThis.crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      activeIdempotencyKeyRef.current = `idem-${uuid}`;
    }
    return activeIdempotencyKeyRef.current;
  };

  const resetAndClose = () => {
    setCheckoutOpen(false);
    activeIdempotencyKeyRef.current = null;
    if (step === "confirmed") {
      setStep("shipping");
      setConfirmed(null);
      setCodOtpPhase(false);
      setCodOtpInput("");
      setCardFlipped(false);
    }
  };

  const validateShipping = (): boolean => {
    if (fullName.trim().length < 2) {
      setShippingError("Please enter your full name.");
      return false;
    }
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      setShippingError(
        "Enter a valid 10-digit Indian mobile number starting with 6–9."
      );
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setShippingError("Please enter a valid email address.");
      return false;
    }
    if (!/^[1-9][0-9]{5}$/.test(pin.trim())) {
      setShippingError("Please enter a valid 6-digit Indian PIN code.");
      return false;
    }
    if (
      address.trim().length < 5 ||
      city.trim().length < 2 ||
      stateName.trim().length < 2
    ) {
      setShippingError(
        "Please complete your street address, city, and state."
      );
      return false;
    }
    setShippingError(null);
    return true;
  };

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateShipping()) {
      activeIdempotencyKeyRef.current = null;
      setPaymentError(null);
      setStep("payment");
    }
  };

  const submitOrderToServer = async (method: PaymentMethod) => {
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setSubmitting(true);
    setPaymentError(null);

    try {
      const payloadItems = cart.map((item) =>
        item.kind === "duo"
          ? {
              id: item.id,
              size: item.size,
              qty: item.qty,
              duoSelection: item.duoSelection,
            }
          : {
              id: item.id,
              size: item.size,
              qty: item.qty,
            }
      );

      const usedVoucherCodes = vouchers
        .filter((v) => v.used)
        .map((v) => v.code);

      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: getOrCreateIdempotencyKey(),
          items: payloadItems,
          couponCode: totals.appliedCouponCode,
          paymentMethod: method,
          usedVoucherCodes,
          giftNote: giftNote.enabled
            ? {
                enabled: true,
                recipientName: giftNote.recipientName.trim(),
                message: giftNote.message.trim(),
              }
            : null,
          shipping: {
            fullName: fullName.trim(),
            mobile: mobile.trim(),
            email: email.trim(),
            pin: pin.trim(),
            city: city.trim(),
            state: stateName.trim(),
            address: address.trim(),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPaymentError(data.error ?? "Unable to place order.");
        return;
      }

      if (
        data.pricing?.appliedCouponType === "cashback" &&
        data.pricing?.appliedCouponCode
      ) {
        markVoucherUsed(data.pricing.appliedCouponCode);
      }

      let savedCode: string | null = null;
      if (data.issuedVoucher) {
        const saved = issueCashbackVoucher(data.orderId, data.issuedVoucher);
        savedCode = saved.code;
      }

      const itemSummary = cart
        .map((item) => {
          if (item.kind === "duo") {
            const spec = getTrayPackSpec(item.size);
            return `${spec.cartTitle} (${formatTraySelectionNames(
              item.duoSelection
            )}) x${item.qty}`;
          }
          return `${FRAGRANCE_MAP[item.id].name} (${item.size}) x${item.qty}`;
        })
        .join(", ");

      const giftSummary =
        data.giftNote?.enabled &&
        (data.giftNote.recipientName || data.giftNote.message)
          ? `To ${data.giftNote.recipientName || "Recipient"}: "${
              data.giftNote.message
            }"`
          : null;

      const hasExactDuo = cart.some(
        (item) => item.kind === "duo" && item.size === "duo"
      );

      const whatsappReceiptUrl = buildWhatsAppOrderUrl({
        items: cart,
        totals: data.pricing,
        giftNote: data.giftNote ?? giftNote,
        paymentMethod: method,
        orderId: data.orderId,
        delivery: {
          fullName: fullName.trim(),
          mobile: mobile.trim(),
          address: address.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pin: pin.trim(),
        },
      });

      setConfirmed({
        orderId: data.orderId,
        eta: data.eta,
        paymentMethod: method,
        total: data.pricing.total,
        issuedVoucher: savedCode,
        issuedVoucherIsFullCashback: hasExactDuo,
        demoMode: Boolean(data.demoMode),
        summaryText: itemSummary,
        giftSummary,
        whatsappReceiptUrl,
      });

      clearCart();
      clearGiftNote();
      activeIdempotencyKeyRef.current = null;
      setStep("confirmed");
    } catch {
      setPaymentError("Network error while confirming your order. Please retry.");
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\D/g, "");
    if (digits.length < 13 || digits.length > 16) {
      setPaymentError("Enter a valid 13–16 digit card number.");
      return;
    }
    if (cardHolder.trim().length < 2) {
      setPaymentError("Enter the cardholder name printed on the card.");
      return;
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry.trim())) {
      setPaymentError("Enter expiry in MM/YY format.");
      return;
    }
    if (!/^\d{3,4}$/.test(cvv.trim())) {
      setPaymentError("Enter the 3 or 4 digit CVV.");
      return;
    }
    await submitOrderToServer("card");
  };

  const isUpiValid = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim());

  const handleUpiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isUpiValid) {
      setPaymentError(
        "Enter a valid UPI ID (for example: name@okhdfcbank or number@ybl)."
      );
      return;
    }
    await submitOrderToServer("upi");
  };

  const handleStartCodOtp = async () => {
    if (submitLockRef.current) return;
    setSubmitting(true);
    setPaymentError(null);
    try {
      const res = await fetch("/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile: mobile.trim(),
          email: email.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPaymentError(data.error ?? "Unable to send COD OTP.");
        return;
      }
      setCodOtpToken(data.token ?? "");
      setCodOtpHint(data.message ?? "Demo Mode: enter verification code 1234.");
      setCodOtpPhase(true);
    } catch {
      setPaymentError("Unable to reach OTP service.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCodOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    if (!/^\d{4}$/.test(codOtpInput.trim())) {
      setPaymentError("Enter the 4-digit verification OTP.");
      return;
    }
    setSubmitting(true);
    setPaymentError(null);
    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile: mobile.trim(),
          otp: codOtpInput.trim(),
          token: codOtpToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPaymentError(data.error ?? "OTP verification failed.");
        setSubmitting(false);
        return;
      }
      await submitOrderToServer("cod");
    } catch {
      setPaymentError("Unable to verify OTP. Please try again.");
      setSubmitting(false);
    }
  };

  const formatCardInput = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    const groups = digits.match(/.{1,4}/g);
    return groups ? groups.join(" ") : "";
  };

  const formatExpiryInput = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={resetAndClose}
            className="fixed inset-0 bg-black/82 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            aria-label="AROMANIA Secure Checkout"
            className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[rgba(212,175,55,0.28)] bg-[#0E0D0C]/92 shadow-[0_32px_90px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
          >
            {/* Warm Ambient Gold Light Streaks */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-[#D4AF37]/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-[#F3E2B3]/10 blur-3xl"
            />

            {/* Header & Progress Stepper */}
            <div className="relative z-10 border-b border-[rgba(212,175,55,0.18)] px-5 py-4 sm:px-7">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Image
                    src="/images/brand/logo-full.png"
                    alt="AROMANIA — Essence of Elegance"
                    width={150}
                    height={88}
                    loading="lazy"
                    decoding="async"
                    className="h-9 w-auto shrink-0 object-contain sm:h-10"
                  />
                  <span className="hidden h-7 w-px bg-[rgba(212,175,55,0.22)] sm:inline-block" />
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.26em] text-[#D4AF37]">
                      Secure Checkout
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs">
                    {[
                      { id: "shipping", label: "1. Shipping" },
                      { id: "payment", label: "2. Payment" },
                      { id: "confirmed", label: "3. Confirmed" },
                    ].map((item, idx) => {
                      const active = step === item.id;
                      const past =
                        (step === "payment" && idx === 0) ||
                        (step === "confirmed" && idx < 2);
                      return (
                        <React.Fragment key={item.id}>
                          <span
                            className={`tracking-wide ${
                              active
                                ? "font-semibold text-[#F3E2B3]"
                                : past
                                ? "text-[#D4AF37]"
                                : "text-[#9E968A]"
                            }`}
                          >
                            {item.label}
                          </span>
                          {idx < 2 && (
                            <span className="text-[#9E968A]/50">→</span>
                          )}
                        </React.Fragment>
                      );
                    })}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetAndClose}
                  aria-label="Close checkout"
                  className="rounded-full border border-[rgba(212,175,55,0.22)] p-2 text-[#9E968A] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="relative z-10 flex-1 overflow-y-auto px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-7 sm:py-6">
              {/* Compact Order Summary Strip on Shipping & Payment Steps */}
              {step !== "confirmed" && cart.length > 0 && (
                <div className="mb-5 rounded-2xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/80 p-3.5 sm:p-4">
                  <div className="flex items-center justify-between gap-2 pb-2.5 text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
                    <span>Order Summary ({activeTotals.itemCount} items)</span>
                    <span className="tabular-nums font-serif text-base font-medium normal-case tracking-normal text-[#F3E2B3]">
                      {formatINR(step === "payment" ? activeTotals.total : totals.total)}
                    </span>
                  </div>

                  <div className="flex gap-3 overflow-x-auto pb-1">
                    {cart.map((item) => {
                      const safeQty = clampQty(item.qty);
                      const title =
                        item.kind === "duo"
                          ? getTrayPackSpec(item.size).shortLabel
                          : FRAGRANCE_MAP[item.id].name;
                      const subtitle =
                        item.kind === "duo"
                          ? formatTraySelectionNames(item.duoSelection)
                          : `${item.size} • Qty ${safeQty}`;
                      return (
                        <div
                          key={item.key}
                          className="flex min-w-[205px] shrink-0 items-center gap-3 rounded-xl border border-[rgba(212,175,55,0.16)] bg-[#0E0D0C]/90 p-2"
                        >
                          <CartItemThumbnail item={item} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-serif text-sm text-[#F7F3EB]">
                              {title}
                            </p>
                            <p className="truncate text-[10px] text-[#9E968A]">
                              {subtitle}
                            </p>
                            <p className="mt-0.5 tabular-nums text-[11px] font-medium text-[#F3E2B3]">
                              {formatINR(getUnitPrice(item) * safeQty)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === "shipping" && (
                <form onSubmit={handleContinueToPayment} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl text-[#F7F3EB]">
                      Guest Delivery Details
                    </h2>
                    <span className="text-[11px] text-[#9E968A]">
                      No account required
                    </span>
                  </div>

                  {savedAddresses.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/75 px-3.5 py-2.5">
                      <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#E5C468]">
                        Saved:
                      </span>
                      {savedAddresses.map((addr) => {
                        const active = selectedAddress?.id === addr.id && pin === addr.pincode;
                        return (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => {
                              selectAddress(addr.id);
                              setFullName(addr.fullName);
                              setMobile(addr.phone);
                              setPin(addr.pincode);
                              setCity(addr.city);
                              setStateName(addr.state);
                              setAddress(addr.addressLine);
                              setShippingError(null);
                            }}
                            className={`rounded-full border px-3 py-1 text-[11px] transition-colors ${
                              active
                                ? "border-[#D4AF37] bg-[#D4AF37]/18 font-medium text-[#F3E2B3]"
                                : "border-white/15 text-[#DDD6C8] hover:border-[#D4AF37]/60 hover:text-[#F7F3EB]"
                            }`}
                          >
                            {addr.label} • {addr.city} ({addr.pincode})
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Aarav Kapoor"
                        className="w-full rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/85 px-3.5 py-2.5 text-sm text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                        10-Digit Mobile (India)
                      </label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        value={mobile}
                        onChange={(e) =>
                          setMobile(
                            e.target.value.replace(/\D/g, "").slice(0, 10)
                          )
                        }
                        placeholder="9876543210"
                        className="tabular-nums w-full rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/85 px-3.5 py-2.5 text-sm text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="aarav@gmail.com"
                        className="w-full rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/85 px-3.5 py-2.5 text-sm text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                        6-Digit PIN Code
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          value={pin}
                          onChange={(e) => {
                            const nextPin = e.target.value
                              .replace(/\D/g, "")
                              .slice(0, 6);
                            setPin(nextPin);
                            if (/^[1-9][0-9]{5}$/.test(nextPin)) {
                              setPinLoading(true);
                            } else {
                              setPinLoading(false);
                              setPinLookup(null);
                            }
                          }}
                          placeholder="400050"
                          className="tabular-nums w-full rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/85 px-3.5 py-2.5 pr-9 text-sm text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                        />
                        {pinLoading && (
                          <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-[#D4AF37]" />
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                        City
                      </label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Mumbai"
                        className="w-full rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/85 px-3.5 py-2.5 text-sm text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                        State
                      </label>
                      <input
                        type="text"
                        required
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="Maharashtra"
                        className="w-full rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/85 px-3.5 py-2.5 text-sm text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  </div>

                  {pinLookup && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[rgba(212,175,55,0.28)] bg-[#141210] px-4 py-2.5 text-xs">
                      <span className="flex items-center gap-2 text-[#F3E2B3]">
                        <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                        {pinLookup.city}, {pinLookup.state} (
                        {pinLookup.isMetro
                          ? "Metro Express"
                          : "Standard Pan-India"}
                        )
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#D4AF37]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#F3E2B3]">
                          ETA: {pinLookup.eta}
                        </span>
                        {pinLookup.codAvailable && (
                          <span className="rounded-full border border-[rgba(212,175,55,0.24)] px-2.5 py-0.5 text-[10px] text-[#9E968A]">
                            COD Eligible
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                      Street Address & Landmark
                    </label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Flat 402, Silver Crest, Near Pali Hill"
                      className="w-full rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/85 px-3.5 py-2.5 text-sm text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  {/* Complimentary Gold-Foil Gift Note */}
                  <GiftNoteSelector />

                  {shippingError && (
                    <p className="rounded-lg border border-red-500/35 bg-red-950/30 px-3 py-2 text-xs text-red-200">
                      {shippingError}
                    </p>
                  )}

                  <div className="flex flex-col gap-3 border-t border-[rgba(212,175,55,0.16)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[11px] text-[#9E968A]">Bag Total</p>
                      <p className="tabular-nums font-serif text-xl text-[#F3E2B3]">
                        {formatINR(totals.total)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <a
                        href={whatsappCheckoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(212,175,55,0.24)] px-4 py-3 text-[11px] font-medium uppercase tracking-[0.14em] text-[#9E968A] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-[#D4AF37]" />
                        Or Complete Order on WhatsApp
                      </a>
                      <button
                        type="submit"
                        className="gold-button inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em]"
                      >
                        Continue to Payment
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {step === "payment" && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        activeIdempotencyKeyRef.current = null;
                        setPaymentError(null);
                        setCodOtpPhase(false);
                        setStep("shipping");
                      }}
                      className="inline-flex items-center gap-1.5 text-xs text-[#9E968A] hover:text-[#F7F3EB]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Edit Shipping
                    </button>

                    <span className="text-xs text-[#9E968A]">
                      Delivering to{" "}
                      <strong className="text-[#F7F3EB]">
                        {city}, {pin}
                      </strong>
                    </span>
                  </div>

                  {/* 3 Polished Payment Method Tabs */}
                  <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[rgba(212,175,55,0.2)] bg-[#070708] p-1.5">
                    {[
                      {
                        id: "card" as PaymentMethod,
                        label: "Card",
                        sub: "Credit / Debit",
                        icon: CreditCard,
                      },
                      {
                        id: "upi" as PaymentMethod,
                        label: "UPI",
                        sub: "5% Extra Off",
                        icon: Smartphone,
                      },
                      {
                        id: "cod" as PaymentMethod,
                        label: "COD",
                        sub: "+₹59 Fee",
                        icon: Truck,
                      },
                    ].map((tab) => {
                      const active = paymentTab === tab.id;
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            activeIdempotencyKeyRef.current = null;
                            setPaymentTab(tab.id);
                            setPaymentError(null);
                          }}
                          className={`flex flex-col items-center justify-center rounded-xl px-2 py-2.5 text-center transition-colors ${
                            active
                              ? "bg-[#D4AF37] text-[#070708]"
                              : "text-[#9E968A] hover:text-[#F7F3EB]"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-semibold">
                            <Icon className="h-3.5 w-3.5" />
                            <span>{tab.label}</span>
                          </div>
                          <span
                            className={`tabular-nums mt-0.5 text-[10px] ${
                              active ? "text-[#070708]/80" : "text-[#D4AF37]"
                            }`}
                          >
                            {tab.sub}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Tab 1: Interactive 3D Metallic Card */}
                  {paymentTab === "card" && (
                    <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
                      <div className="space-y-3 md:col-span-6">
                        <div className="mx-auto flex w-fit rounded-full border border-[rgba(212,175,55,0.24)] bg-[#070708] p-1">
                          {(["credit", "debit"] as CardTier[]).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setCardTier(t)}
                              className={`rounded-full px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
                                cardTier === t
                                  ? "bg-[#D4AF37] text-[#070708]"
                                  : "text-[#9E968A] hover:text-[#F7F3EB]"
                              }`}
                            >
                              {t === "credit" ? "Credit Card" : "Debit Card"}
                            </button>
                          ))}
                        </div>

                        <InteractiveCard3D
                          tier={cardTier}
                          cardNumber={cardNumber}
                          cardHolder={cardHolder}
                          expiry={expiry}
                          cvv={cvv}
                          isFlipped={cardFlipped}
                          onToggleFlip={() => setCardFlipped((f) => !f)}
                        />
                      </div>

                      <form
                        onSubmit={handleCardSubmit}
                        className="space-y-3 md:col-span-6"
                      >
                        <div>
                          <label className="mb-1 block text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                            Cardholder Name
                          </label>
                          <input
                            type="text"
                            required
                            value={cardHolder}
                            onFocus={() => setCardFlipped(false)}
                            onChange={(e) => setCardHolder(e.target.value)}
                            placeholder="AARAV KAPOOR"
                            className="w-full rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/85 px-3.5 py-2.5 text-sm uppercase text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                            Card Number
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            required
                            value={cardNumber}
                            onFocus={() => setCardFlipped(false)}
                            onChange={(e) =>
                              setCardNumber(formatCardInput(e.target.value))
                            }
                            placeholder="4532 8910 2234 5678"
                            className="tabular-nums w-full rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/85 px-3.5 py-2.5 font-mono text-sm text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="mb-1 block text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                              Expiry (MM/YY)
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={5}
                              required
                              value={expiry}
                              onFocus={() => setCardFlipped(false)}
                              onChange={(e) =>
                                setExpiry(formatExpiryInput(e.target.value))
                              }
                              placeholder="08/29"
                              className="tabular-nums w-full rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/85 px-3.5 py-2.5 font-mono text-sm text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                            />
                          </div>

                          <div>
                            <div className="mb-1 flex items-center justify-between">
                              <label className="text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                                CVV
                              </label>
                              <button
                                type="button"
                                onClick={() => setCardFlipped((f) => !f)}
                                className="inline-flex items-center gap-1 text-[10px] text-[#D4AF37] hover:underline"
                              >
                                <RotateCw className="h-2.5 w-2.5" />
                                {cardFlipped ? "Show Front" : "Flip to CVV"}
                              </button>
                            </div>
                            <input
                              type="password"
                              inputMode="numeric"
                              maxLength={4}
                              required
                              value={cvv}
                              onFocus={() => setCardFlipped(true)}
                              onBlur={() => setCardFlipped(false)}
                              onChange={(e) =>
                                setCvv(
                                  e.target.value.replace(/\D/g, "").slice(0, 4)
                                )
                              }
                              placeholder="•••"
                              className="tabular-nums w-full rounded-xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/85 px-3.5 py-2.5 font-mono text-sm text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                            />
                          </div>
                        </div>

                        {paymentError && (
                          <p className="rounded-lg border border-red-500/35 bg-red-950/30 px-3 py-2 text-xs text-red-200">
                            {paymentError}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={submitting}
                          className="gold-button mt-2 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-semibold uppercase tracking-[0.18em] disabled:opacity-60"
                        >
                          {submitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <span className="tabular-nums">
                                Pay {formatINR(activeTotals.total)} Now
                              </span>
                              <ArrowRight className="h-4 w-4" />
                            </>
                          )}
                        </button>
                      </form>
                    </div>
                  )}

                  {/* Tab 2: UPI (Instant 5% Off) */}
                  {paymentTab === "upi" && (
                    <form
                      onSubmit={handleUpiSubmit}
                      className="grid grid-cols-1 gap-6 md:grid-cols-12"
                    >
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-[rgba(212,175,55,0.24)] bg-[#070708] p-5 md:col-span-5">
                        <span className="tabular-nums rounded-full border border-[rgba(212,175,55,0.35)] bg-[#D4AF37]/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3E2B3]">
                          5% Prepaid Privilege Saved (
                          {formatINR(activeTotals.upiDiscount)})
                        </span>

                        <div className="mt-4 rounded-xl border border-[rgba(212,175,55,0.35)] bg-[#0E0D0C] p-3">
                          <svg
                            viewBox="0 0 120 120"
                            className="h-32 w-32"
                            aria-label="Dark luxury UPI QR code"
                          >
                            <rect
                              width="120"
                              height="120"
                              rx="8"
                              fill="#070708"
                            />
                            <rect
                              x="10"
                              y="10"
                              width="26"
                              height="26"
                              rx="3"
                              fill="none"
                              stroke="#D4AF37"
                              strokeWidth="4"
                            />
                            <rect
                              x="18"
                              y="18"
                              width="10"
                              height="10"
                              fill="#F3E2B3"
                            />
                            <rect
                              x="84"
                              y="10"
                              width="26"
                              height="26"
                              rx="3"
                              fill="none"
                              stroke="#D4AF37"
                              strokeWidth="4"
                            />
                            <rect
                              x="92"
                              y="18"
                              width="10"
                              height="10"
                              fill="#F3E2B3"
                            />
                            <rect
                              x="10"
                              y="84"
                              width="26"
                              height="26"
                              rx="3"
                              fill="none"
                              stroke="#D4AF37"
                              strokeWidth="4"
                            />
                            <rect
                              x="18"
                              y="92"
                              width="10"
                              height="10"
                              fill="#F3E2B3"
                            />
                            <path
                              d="M46 14h8v8h-8zM62 14h10v8H62zM46 30h16v8H46zM68 26h8v14h-8zM14 48h14v8H14zM36 48h8v16h-8zM54 46h12v12H54zM74 48h12v8H74zM96 46h12v10H96zM14 66h10v10H14zM48 68h18v8H48zM76 66h12v12H76zM96 68h12v14H96zM48 86h12v12H48zM68 88h10v16H68zM88 90h18v12H88z"
                              fill="#F3E2B3"
                            />
                          </svg>
                        </div>

                        <p className="mt-3 tabular-nums font-serif text-xl text-[#F3E2B3]">
                          Payable: {formatINR(activeTotals.total)}
                        </p>
                      </div>

                      <div className="flex flex-col justify-between space-y-4 md:col-span-7">
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.2em] text-[#9E968A]">
                            Choose UPI App
                          </p>
                          <div className="mt-2 grid grid-cols-4 gap-2">
                            {UPI_APPS.map((app) => (
                              <button
                                key={app}
                                type="button"
                                onClick={() => setSelectedUpiApp(app)}
                                className={`rounded-xl border py-2 text-xs font-medium transition-colors ${
                                  selectedUpiApp === app
                                    ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E2B3]"
                                    : "border-[rgba(212,175,55,0.2)] bg-[#070708] text-[#9E968A] hover:text-[#F7F3EB]"
                                }`}
                              >
                                {app}
                              </button>
                            ))}
                          </div>

                          <div className="mt-4">
                            <label className="mb-1 block text-[11px] uppercase tracking-[0.16em] text-[#9E968A]">
                              Enter {selectedUpiApp} / UPI ID
                            </label>
                            <div className="relative">
                              <input
                                type="text"
                                required
                                value={upiId}
                                onChange={(e) => setUpiId(e.target.value)}
                                placeholder="aarav@okhdfcbank"
                                className="w-full rounded-xl border border-[rgba(212,175,55,0.22)] bg-[#070708]/85 px-3.5 py-2.5 pr-10 text-sm text-[#F7F3EB] placeholder:text-[#9E968A]/50 focus:border-[#D4AF37] focus:outline-none"
                              />
                              {isUpiValid && (
                                <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-emerald-400" />
                              )}
                            </div>
                            {isUpiValid && (
                              <p className="mt-1 text-[11px] text-emerald-400">
                                Verified UPI handle format
                              </p>
                            )}
                          </div>
                        </div>

                        {paymentError && (
                          <p className="rounded-lg border border-red-500/35 bg-red-950/30 px-3 py-2 text-xs text-red-200">
                            {paymentError}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={submitting}
                          className="gold-button flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-semibold uppercase tracking-[0.18em] disabled:opacity-60"
                        >
                          {submitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <span className="tabular-nums">
                                Pay {formatINR(activeTotals.total)} via UPI
                              </span>
                              <ArrowRight className="h-4 w-4" />
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Tab 3: Cash on Delivery (+₹59 + OTP Verification) */}
                  {paymentTab === "cod" && (
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-[rgba(212,175,55,0.22)] bg-[#141210] p-4 text-xs">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="tabular-nums font-semibold text-[#F7F3EB]">
                              Cash on Delivery Handling Fee (+
                              {formatINR(STORE_CONFIG.payment.codFee)})
                            </p>
                            <p className="mt-1 leading-relaxed text-[#9E968A]">
                              COD orders require quick OTP confirmation and a
                              ₹59 courier verification fee. Switch to UPI above
                              to save{" "}
                              <span className="tabular-nums text-[#F3E2B3]">
                                {formatINR(upiSavingsPreview)}
                              </span>{" "}
                              instantly and waive the ₹59 fee.
                            </p>
                          </div>
                          <span className="tabular-nums shrink-0 font-serif text-xl text-[#F3E2B3]">
                            {formatINR(activeTotals.total)}
                          </span>
                        </div>
                      </div>

                      {!codOtpPhase ? (
                        <div className="space-y-3">
                          {paymentError && (
                            <p className="rounded-lg border border-red-500/35 bg-red-950/30 px-3 py-2 text-xs text-red-200">
                              {paymentError}
                            </p>
                          )}
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={handleStartCodOtp}
                            className="gold-button flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-semibold uppercase tracking-[0.18em] disabled:opacity-60"
                          >
                            {submitting ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                Verify & Place COD Order
                                <ArrowRight className="h-4 w-4" />
                              </>
                            )}
                          </button>
                        </div>
                      ) : (
                        <form
                          onSubmit={handleVerifyCodOtp}
                          className="space-y-3 rounded-2xl border border-[rgba(212,175,55,0.34)] bg-[#070708]/85 p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-[#F3E2B3]">
                              Enter 4-Digit Verification OTP
                            </p>
                            <span className="tabular-nums text-[11px] text-[#9E968A]">
                              +91 {mobile}
                            </span>
                          </div>

                          {codOtpHint && (
                            <p className="text-[11px] text-[#D4AF37]">
                              {codOtpHint}
                            </p>
                          )}

                          <div className="flex gap-2.5">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              required
                              value={codOtpInput}
                              onChange={(e) =>
                                setCodOtpInput(
                                  e.target.value.replace(/\D/g, "").slice(0, 4)
                                )
                              }
                              placeholder="1234"
                              className="tabular-nums min-h-[44px] w-28 shrink-0 rounded-xl border border-[rgba(212,175,55,0.28)] bg-[#0E0D0C] px-3 py-2.5 text-center font-mono text-base tracking-[0.3em] text-[#F7F3EB] focus:border-[#D4AF37] focus:outline-none sm:w-36"
                            />
                            <button
                              type="submit"
                              disabled={submitting}
                              className="gold-button flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] disabled:opacity-60 sm:text-xs sm:tracking-[0.16em]"
                            >
                              {submitting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                "Confirm COD Order"
                              )}
                            </button>
                          </div>

                          {paymentError && (
                            <p className="rounded-lg border border-red-500/35 bg-red-950/30 px-3 py-2 text-xs text-red-200">
                              {paymentError}
                            </p>
                          )}
                        </form>
                      )}
                    </div>
                  )}

                  {/* WhatsApp Backup Checkout Link */}
                  <div className="border-t border-[rgba(212,175,55,0.14)] pt-3 text-center">
                    <a
                      href={whatsappCheckoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#9E968A] transition-colors hover:text-[#F3E2B3]"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-[#D4AF37]" />
                      Or Complete Order on WhatsApp
                    </a>
                  </div>
                </div>
              )}

              {step === "confirmed" && confirmed && (
                <div className="space-y-5 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15">
                    <ShieldCheck className="h-7 w-7 text-[#F3E2B3]" />
                  </div>

                  <div>
                    <p className="text-[10px] uppercase tracking-[0.28em] text-[#D4AF37]">
                      Order Confirmed
                    </p>
                    <h2 className="mt-1 font-serif text-3xl text-[#F7F3EB]">
                      Thank You, {fullName.split(" ")[0]}
                    </h2>
                    <p className="mt-1 text-xs text-[#9E968A]">
                      Order ID:{" "}
                      <span className="tabular-nums font-semibold text-[#F3E2B3]">
                        {confirmed.orderId}
                      </span>{" "}
                      • Estimated Delivery: {confirmed.eta}
                    </p>
                  </div>

                  <div className="mx-auto flex max-w-md flex-wrap items-center justify-center gap-2 text-[11px]">
                    <span className="rounded-full border border-[rgba(212,175,55,0.28)] bg-[#141210] px-3 py-1 uppercase tracking-[0.16em] text-[#F3E2B3]">
                      Method: {confirmed.paymentMethod.toUpperCase()}
                    </span>
                    <span className="tabular-nums rounded-full border border-[rgba(212,175,55,0.28)] bg-[#141210] px-3 py-1 text-[#F7F3EB]">
                      Total: {formatINR(confirmed.total)}
                    </span>
                  </div>

                  {confirmed.giftSummary && (
                    <div className="mx-auto max-w-md rounded-xl border border-[rgba(212,175,55,0.24)] bg-[#141210] px-4 py-3 text-xs text-[#F3E2B3]">
                      Complimentary Gold-Foil Card Attached:{" "}
                      <span className="italic text-[#9E968A]">
                        {confirmed.giftSummary}
                      </span>
                    </div>
                  )}

                  {confirmed.issuedVoucher && (
                    <div className="mx-auto max-w-md rounded-2xl border border-[#D4AF37] bg-gradient-to-br from-[#231B0E] via-[#141210] to-[#1D160B] p-5 text-left shadow-[0_18px_45px_rgba(212,175,55,0.16)]">
                      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-[#D4AF37]">
                        <Gift className="h-3.5 w-3.5" />
                        <span>
                          {confirmed.issuedVoucherIsFullCashback
                            ? "100% Duo Cashback Earned"
                            : "₹258 Bottle Credit Earned"}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[rgba(212,175,55,0.32)] bg-[#070708]/85 px-4 py-3">
                        <span className="tabular-nums font-mono text-base font-semibold tracking-[0.18em] text-[#F3E2B3] sm:text-lg sm:tracking-[0.2em]">
                          {confirmed.issuedVoucher}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(
                              confirmed.issuedVoucher ?? ""
                            );
                            setCopiedCode(true);
                            window.setTimeout(() => setCopiedCode(false), 2000);
                          }}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#D4AF37] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#070708]"
                        >
                          {copiedCode ? (
                            <>
                              <Check className="h-3 w-3" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy Code
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-[#9E968A]">
                        Redeem toward any 50ml Extrait bottle (₹349) for ₹258
                        instant credit (pay ₹91).
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
                    <a
                      href={confirmed.whatsappReceiptUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[rgba(212,175,55,0.34)] bg-[#141210] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F3E2B3] transition-colors hover:border-[#D4AF37]"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-[#D4AF37]" />
                      Share Receipt on WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={resetAndClose}
                      className="gold-button rounded-full px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.18em]"
                    >
                      Continue Exploring
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
  );
}
