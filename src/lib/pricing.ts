import {
  BottleSize,
  FRAGRANCE_MAP,
  FragranceId,
  STORE_CONFIG,
  TRAY_PACK_SPECS,
  TrayPackSize,
} from "@/config/storeConfig";

export type PaymentMethod = "card" | "upi" | "cod";

export interface SingleCartItem {
  key: string;
  kind: "single";
  id: FragranceId;
  size: BottleSize;
  qty: number;
}

export interface DuoCartItem {
  key: string;
  kind: "duo";
  id: "discovery-duo" | "discovery-trio" | "discovery-vault6";
  size: TrayPackSize;
  qty: number;
  duoSelection: FragranceId[];
}

export type CartItem = SingleCartItem | DuoCartItem;

export interface SavedVoucher {
  code: string;
  amount: number;
  createdAt: string;
  used: boolean;
  orderId: string;
}

export interface GiftNotePayload {
  enabled: boolean;
  recipientName: string;
  message: string;
}

export interface CouponValidationResult {
  valid: boolean;
  normalizedCode: string;
  type: "promo" | "cashback" | null;
  reason?: string;
}

export interface OrderTotals {
  mrpSubtotal: number;
  directDiscount: number;
  subtotal: number;
  promoDiscount: number;
  upiDiscount: number;
  shippingFee: number;
  codFee: number;
  total: number;
  totalPaise: number;
  appliedCouponCode: string | null;
  appliedCouponType: "promo" | "cashback" | null;
  couponError: string | null;
  has50ml: boolean;
  hasDuo: boolean;
  itemCount: number;
  amountToFreeShipping: number;
  freeShippingUnlocked: boolean;
}

const CASHBACK_CODE_PATTERN = /^CB258-[A-Z0-9]{4,8}$/;
const VOUCHER_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeSingleItemKey(id: FragranceId, size: BottleSize): string {
  return `single:${id}:${size}`;
}

export function makeDuoItemKey(
  selection: FragranceId[],
  size: TrayPackSize = "duo"
): string {
  return `${size}:${selection.join("+")}`;
}

export function getTrayPackSpec(size: string | undefined) {
  if (size === "trio" || size === "vault6") {
    return TRAY_PACK_SPECS[size];
  }
  return TRAY_PACK_SPECS.duo;
}

export function formatTraySelectionNames(
  selection: FragranceId[],
  withVolume = false
): string {
  if (selection.length === 6) {
    const uniqueCount = new Set(selection).size;
    if (uniqueCount === 6) {
      return withVolume
        ? "All 6 Signature Extraits (10ml x6)"
        : "All 6 Signature Extraits";
    }
  }
  return selection
    .map((id) => {
      const name = FRAGRANCE_MAP[id]?.name ?? id;
      return withVolume ? `${name} (10ml)` : name;
    })
    .join(" + ");
}

export function clampQty(qty: number): number {
  if (!Number.isFinite(qty)) return 1;
  return Math.min(10, Math.max(1, Math.floor(qty)));
}

/** Strips HTML tags, angle brackets, and script-like control chars from user strings */
export function sanitizePlainText(raw: unknown, maxLen = 200): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export interface PriceAnchor {
  price: number;
  mrp: number;
  discountPct: number;
  discountBadge: string;
  discountText: string;
}

const PRICE_ANCHOR_TABLE: Record<
  BottleSize | TrayPackSize,
  { price: number; mrp: number }
> = {
  "50ml": {
    price: STORE_CONFIG.pricing["50ml"],
    mrp: STORE_CONFIG.pricing["50mlMrp"],
  },
  "10ml": {
    price: STORE_CONFIG.pricing["10ml"],
    mrp: STORE_CONFIG.pricing["10mlMrp"],
  },
  duo: {
    price: TRAY_PACK_SPECS.duo.price,
    mrp: TRAY_PACK_SPECS.duo.mrp,
  },
  trio: {
    price: TRAY_PACK_SPECS.trio.price,
    mrp: TRAY_PACK_SPECS.trio.mrp,
  },
  vault6: {
    price: TRAY_PACK_SPECS.vault6.price,
    mrp: TRAY_PACK_SPECS.vault6.mrp,
  },
};

/** Display-only MRP and percentage savings metadata; checkout math uses selling price unchanged. */
export function getPriceAnchor(variant: BottleSize | TrayPackSize): PriceAnchor {
  const entry = PRICE_ANCHOR_TABLE[variant];
  const discountPct = Math.max(
    0,
    Math.round(((entry.mrp - entry.price) / entry.mrp) * 100)
  );
  return {
    price: entry.price,
    mrp: entry.mrp,
    discountPct,
    discountBadge: `${discountPct}% OFF`,
    discountText: `${discountPct}% off`,
  };
}

export function getUnitPrice(item: Pick<CartItem, "kind" | "size">): number {
  if (item.kind === "duo") {
    return getTrayPackSpec(item.size).price;
  }
  return STORE_CONFIG.pricing[item.size];
}

export function getUnitPriceAnchor(
  item: Pick<CartItem, "kind" | "size">
): PriceAnchor {
  if (item.kind === "duo") {
    return getPriceAnchor(getTrayPackSpec(item.size).size);
  }
  return getPriceAnchor(item.size as BottleSize);
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function generateCashbackVoucherCode(): string {
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(Math.random() * VOUCHER_CHARSET.length);
    suffix += VOUCHER_CHARSET[idx];
  }
  return `${STORE_CONFIG.coupons.cashbackPrefix}${suffix}`;
}

export function validateCouponCode(
  rawCode: unknown,
  options: { has50ml: boolean; usedCodes?: string[] }
): CouponValidationResult {
  const normalizedCode =
    typeof rawCode === "string" ? rawCode.trim().toUpperCase() : "";
  if (!normalizedCode) {
    return {
      valid: false,
      normalizedCode: "",
      type: null,
      reason: "Enter a promo or cashback code.",
    };
  }

  if (normalizedCode === STORE_CONFIG.coupons.demoPromoCode) {
    return {
      valid: true,
      normalizedCode,
      type: "promo",
    };
  }

  if (CASHBACK_CODE_PATTERN.test(normalizedCode)) {
    const usedSet = new Set(
      (options.usedCodes ?? []).map((code) => String(code).trim().toUpperCase())
    );
    if (usedSet.has(normalizedCode)) {
      return {
        valid: false,
        normalizedCode,
        type: null,
        reason: "This ₹258 cashback voucher has already been redeemed.",
      };
    }
    if (!options.has50ml) {
      return {
        valid: false,
        normalizedCode,
        type: null,
        reason:
          "Add a 50ml Extrait bottle (₹349) to redeem your ₹258 cashback voucher.",
      };
    }
    return {
      valid: true,
      normalizedCode,
      type: "cashback",
    };
  }

  return {
    valid: false,
    normalizedCode,
    type: null,
    reason: "Invalid code. Use AROMANIA10 or a valid CB258 voucher.",
  };
}

export function isValidFragranceId(id: string): id is FragranceId {
  return Object.prototype.hasOwnProperty.call(FRAGRANCE_MAP, id);
}

export function calculateOrderTotals(params: {
  items: CartItem[];
  couponCode?: string | null;
  paymentMethod?: PaymentMethod;
  usedVoucherCodes?: string[];
}): OrderTotals {
  const {
    items,
    couponCode = null,
    paymentMethod = "card",
    usedVoucherCodes = [],
  } = params;

  let mrpSubtotal = 0;
  let subtotal = 0;
  let itemCount = 0;
  let has50ml = false;
  let hasDuo = false;

  for (const item of items) {
    const qty = clampQty(item.qty);
    const unitPrice = getUnitPrice(item);
    const unitAnchor = getUnitPriceAnchor(item);
    mrpSubtotal += unitAnchor.mrp * qty;
    subtotal += unitPrice * qty;
    itemCount += qty;

    if (item.kind === "single" && item.size === "50ml") {
      has50ml = true;
    }
    if (item.kind === "duo") {
      hasDuo = true;
    }
  }

  let appliedCouponCode: string | null = null;
  let appliedCouponType: "promo" | "cashback" | null = null;
  let couponError: string | null = null;
  let promoDiscount = 0;

  const cleanCouponCode = typeof couponCode === "string" ? couponCode.trim() : "";
  if (cleanCouponCode.length > 0 && subtotal > 0) {
    const validation = validateCouponCode(cleanCouponCode, {
      has50ml,
      usedCodes: usedVoucherCodes,
    });

    if (validation.valid && validation.type === "promo") {
      appliedCouponCode = validation.normalizedCode;
      appliedCouponType = "promo";
      promoDiscount = Math.round(
        subtotal * STORE_CONFIG.coupons.demoPromoDiscountRate
      );
    } else if (validation.valid && validation.type === "cashback") {
      appliedCouponCode = validation.normalizedCode;
      appliedCouponType = "cashback";
      promoDiscount = Math.min(STORE_CONFIG.coupons.cashbackAmount, subtotal);
    } else {
      couponError = validation.reason ?? "Invalid promo code.";
    }
  }

  const afterPromo = Math.max(0, subtotal - promoDiscount);
  const freeShippingUnlocked = subtotal >= STORE_CONFIG.shipping.freeAbove;
  const shippingFee =
    subtotal > 0 && !freeShippingUnlocked
      ? STORE_CONFIG.shipping.standardFee
      : 0;

  const upiDiscount =
    paymentMethod === "upi" && afterPromo > 0
      ? Math.round(afterPromo * STORE_CONFIG.payment.upiDiscountRate)
      : 0;

  const codFee =
    paymentMethod === "cod" && subtotal > 0 ? STORE_CONFIG.payment.codFee : 0;

  const total = Math.max(0, afterPromo - upiDiscount + shippingFee + codFee);
  const totalPaise = Math.round(total * 100);
  const amountToFreeShipping = Math.max(
    0,
    STORE_CONFIG.shipping.freeAbove - subtotal
  );

  const directDiscount = Math.max(0, mrpSubtotal - subtotal);

  return {
    mrpSubtotal,
    directDiscount,
    subtotal,
    promoDiscount,
    upiDiscount,
    shippingFee,
    codFee,
    total,
    totalPaise,
    appliedCouponCode,
    appliedCouponType,
    couponError,
    has50ml,
    hasDuo,
    itemCount,
    amountToFreeShipping,
    freeShippingUnlocked,
  };
}

/** Builds a clean, WhatsApp-formatted order summary shared by BagDrawer and CheckoutModal. */
export function buildWhatsAppOrderUrl(params: {
  items: CartItem[];
  totals: OrderTotals;
  giftNote: GiftNotePayload;
  paymentMethod?: PaymentMethod;
  orderId?: string | null;
  delivery?: {
    fullName?: string;
    phone?: string;
    mobile?: string;
    addressLine?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    pin?: string;
  } | null;
}): string {
  const { items, totals, giftNote, paymentMethod, orderId, delivery } = params;

  const itemLines = items.map((item, idx) => {
    const qty = clampQty(item.qty);
    const lineTotal = formatINR(getUnitPrice(item) * qty);
    if (item.kind === "duo") {
      const spec = getTrayPackSpec(item.size);
      const chosenScents = formatTraySelectionNames(item.duoSelection);
      return `${idx + 1}. *${spec.cartTitle}* (${chosenScents}) x${qty}: ${lineTotal}`;
    }
    const scent = FRAGRANCE_MAP[item.id];
    return `${idx + 1}. *${scent.name}* (${item.size}) x${qty}: ${lineTotal}`;
  });

  const mrpSavings = totals.directDiscount;
  const promoLabel =
    totals.appliedCouponType === "cashback"
      ? `₹258 Bottle Credit (${totals.appliedCouponCode})`
      : `Promo (${totals.appliedCouponCode})`;

  const summaryLines = [
    `Subtotal: ${formatINR(totals.subtotal)}`,
    ...(mrpSavings > 0 ? [`Catalog Savings: -${formatINR(mrpSavings)}`] : []),
    ...(totals.promoDiscount > 0 && totals.appliedCouponCode
      ? [`${promoLabel}: -${formatINR(totals.promoDiscount)}`]
      : []),
    ...(totals.upiDiscount > 0
      ? [`Prepaid UPI (5% Off): -${formatINR(totals.upiDiscount)}`]
      : []),
    `Shipping: ${
      totals.shippingFee === 0 ? "FREE" : formatINR(totals.shippingFee)
    }`,
    ...(totals.codFee > 0
      ? [`COD Handling Fee: +${formatINR(totals.codFee)}`]
      : []),
    ...(paymentMethod
      ? [`Payment Preference: ${paymentMethod.toUpperCase()}`]
      : []),
    `*Total Payable: ${formatINR(totals.total)}*`,
  ];

  const cleanGiftTo = giftNote.recipientName.trim();
  const cleanGiftMsg = giftNote.message.trim();
  const giftSection =
    giftNote.enabled && (cleanGiftTo || cleanGiftMsg)
      ? `\n\n*Gift Note:*\nTo: ${cleanGiftTo || "Recipient"}\nMessage: "${cleanGiftMsg}"`
      : "";

  const cleanName = delivery?.fullName?.trim() || "";
  const cleanPhone = (delivery?.phone ?? delivery?.mobile ?? "").trim();
  const cleanLine = (delivery?.addressLine ?? delivery?.address ?? "").trim();
  const cleanCity = delivery?.city?.trim() || "";
  const cleanState = delivery?.state?.trim() || "";
  const cleanPin = (delivery?.pincode ?? delivery?.pin ?? "").trim();

  const locationLine = [
    cleanLine,
    [cleanCity, cleanState].filter(Boolean).join(", "),
    cleanPin ? `- ${cleanPin}` : "",
  ]
    .filter(Boolean)
    .join(", ")
    .replace(", - ", " - ");

  const hasAddress = Boolean(cleanName || cleanPhone || locationLine);
  const deliverySection = hasAddress
    ? `\n\n*Delivery Details:*\n${[
        [cleanName, cleanPhone].filter(Boolean).join(" | "),
        locationLine,
      ]
        .filter(Boolean)
        .join("\n")}`
    : `\n\n*Delivery Details:*\n_I'll share my Name, Delivery Address & PIN below to confirm dispatch._`;

  const header = orderId
    ? `*AROMANIA | New Order Request*\nOrder Ref: *${orderId}*`
    : `*AROMANIA | New Order Request*`;

  const message = `${header}\n\n*Items:*\n${itemLines.join(
    "\n"
  )}\n\n*Summary:*\n${summaryLines.join(
    "\n"
  )}${giftSection}${deliverySection}\n\nPlease confirm my order for dispatch.`;

  return `https://wa.me/${STORE_CONFIG.brand.whatsappNumber}?text=${encodeURIComponent(
    message
  )}`;
}
