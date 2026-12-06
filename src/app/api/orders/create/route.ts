import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { FragranceId, TrayPackSize } from "@/config/storeConfig";
import {
  calculateOrderTotals,
  CartItem,
  generateCashbackVoucherCode,
  getTrayPackSpec,
  GiftNotePayload,
  isValidFragranceId,
  makeDuoItemKey,
  makeSingleItemKey,
  PaymentMethod,
  sanitizePlainText,
} from "@/lib/pricing";
import { classifyMetroCity, isValidIndianPin } from "@/lib/pincodeFallback";

interface IncomingItem {
  id?: string;
  size?: string;
  qty?: unknown;
  duoSelection?: string[];
}

interface IncomingOrderBody {
  idempotencyKey?: string;
  items?: IncomingItem[];
  couponCode?: string | null;
  paymentMethod?: string;
  usedVoucherCodes?: string[];
  giftNote?: {
    enabled?: boolean;
    recipientName?: string;
    message?: string;
  } | null;
  shipping?: {
    fullName?: string;
    mobile?: string;
    email?: string;
    pin?: string;
    city?: string;
    state?: string;
    address?: string;
  };
}

// In-memory idempotency cache with 10-minute TTL (replace/back with Supabase unique constraint in production)
const idempotencyStore = new Map<
  string,
  { expiresAt: number; payload: Record<string, unknown> }
>();

function pruneExpiredIdempotency() {
  const now = Date.now();
  for (const [key, entry] of idempotencyStore.entries()) {
    if (entry.expiresAt <= now) {
      idempotencyStore.delete(key);
    }
  }
}

function generateOrderId(): string {
  const token = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `ARM-2026-${token}`;
}

function asPlainObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function hashOrderPayload(payload: unknown): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex")
    .slice(0, 24);
}

export async function POST(request: Request) {
  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON order payload." },
      { status: 400 }
    );
  }

  const parsedObj = asPlainObject(rawJson);
  if (!parsedObj) {
    return NextResponse.json(
      { error: "Order payload must be a JSON object." },
      { status: 400 }
    );
  }
  const body = parsedObj as IncomingOrderBody;

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) {
    return NextResponse.json(
      { error: "Your fragrance bag is empty." },
      { status: 400 }
    );
  }
  if (rawItems.length > 30) {
    return NextResponse.json(
      { error: "Too many separate items in one order." },
      { status: 400 }
    );
  }

  // Strictly validate quantities (integers 1..10 only) and reconstruct every SKU price server-side
  const normalizedItems: CartItem[] = [];
  for (const entry of rawItems) {
    const raw = asPlainObject(entry) as IncomingItem | null;
    if (!raw) {
      return NextResponse.json(
        { error: "Each item in your bag must be a valid product entry." },
        { status: 400 }
      );
    }

    if (
      typeof raw.qty !== "number" ||
      !Number.isInteger(raw.qty) ||
      raw.qty < 1 ||
      raw.qty > 10
    ) {
      return NextResponse.json(
        { error: "Item quantities must be whole integers between 1 and 10." },
        { status: 400 }
      );
    }

    const qty = raw.qty;
    const rawId = typeof raw.id === "string" ? raw.id : "";
    const rawSize = typeof raw.size === "string" ? raw.size : "";

    const traySizeBySize: TrayPackSize | null =
      rawSize === "trio" || rawSize === "vault6" || rawSize === "duo"
        ? rawSize
        : null;
    const traySizeById: TrayPackSize | null =
      rawId === "discovery-trio"
        ? "trio"
        : rawId === "discovery-vault6"
          ? "vault6"
          : rawId === "discovery-duo"
            ? "duo"
            : null;

    if (traySizeBySize && traySizeById && traySizeBySize !== traySizeById) {
      return NextResponse.json(
        { error: "Discovery box identifier and pack size do not match." },
        { status: 400 }
      );
    }

    const traySize = traySizeBySize ?? traySizeById;

    if (traySize) {
      const traySpec = getTrayPackSpec(traySize);
      const sel = Array.isArray(raw.duoSelection) ? raw.duoSelection : [];
      if (
        sel.length !== traySpec.slotCount ||
        sel.some((id) => typeof id !== "string" || !isValidFragranceId(id))
      ) {
        return NextResponse.json(
          { error: `Invalid ${traySpec.cartTitle} fragrance selection.` },
          { status: 400 }
        );
      }
      const selection = sel as FragranceId[];
      normalizedItems.push({
        key: makeDuoItemKey(selection, traySpec.size),
        kind: "duo",
        id: traySpec.productId,
        size: traySpec.size,
        qty,
        duoSelection: selection,
      });
      continue;
    }

    if (
      !rawId ||
      !isValidFragranceId(rawId) ||
      (rawSize !== "50ml" && rawSize !== "10ml")
    ) {
      return NextResponse.json(
        { error: "One or more items in your bag could not be verified." },
        { status: 400 }
      );
    }

    normalizedItems.push({
      key: makeSingleItemKey(rawId, rawSize),
      kind: "single",
      id: rawId,
      size: rawSize,
      qty,
    });
  }

  const paymentMethod: PaymentMethod =
    body.paymentMethod === "upi" || body.paymentMethod === "cod"
      ? body.paymentMethod
      : "card";

  const shipping = asPlainObject(body.shipping) as IncomingOrderBody["shipping"];
  const fullName = sanitizePlainText(shipping?.fullName, 80);
  const mobile = asTrimmedString(shipping?.mobile);
  const email = sanitizePlainText(shipping?.email, 120);
  const pin = asTrimmedString(shipping?.pin);
  const city = sanitizePlainText(shipping?.city, 60);
  const state = sanitizePlainText(shipping?.state, 60);
  const address = sanitizePlainText(shipping?.address, 220);

  if (fullName.length < 2) {
    return NextResponse.json(
      { error: "Please enter the recipient's full name." },
      { status: 400 }
    );
  }
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    return NextResponse.json(
      { error: "Enter a valid 10-digit Indian mobile number starting with 6–9." },
      { status: 400 }
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address for your order confirmation." },
      { status: 400 }
    );
  }
  if (!isValidIndianPin(pin)) {
    return NextResponse.json(
      { error: "Please enter a valid 6-digit Indian PIN code." },
      { status: 400 }
    );
  }
  if (address.length < 5 || city.length < 2 || state.length < 2) {
    return NextResponse.json(
      { error: "Please complete your street address, city, and state." },
      { status: 400 }
    );
  }

  const rawGift = asPlainObject(body.giftNote) as IncomingOrderBody["giftNote"];
  const giftNote: GiftNotePayload | null = rawGift?.enabled
    ? {
        enabled: true,
        recipientName: sanitizePlainText(rawGift.recipientName, 50),
        message: sanitizePlainText(rawGift.message, 140),
      }
    : null;

  const couponCode =
    typeof body.couponCode === "string" ? body.couponCode.trim() : null;

  const usedVoucherCodes = Array.isArray(body.usedVoucherCodes)
    ? body.usedVoucherCodes
        .filter((c): c is string => typeof c === "string")
        .map((c) => sanitizePlainText(c, 24).toUpperCase())
    : [];

  // Bind idempotency key to payload hash so distinct orders/buyers never collide or leak PII
  const rawIdempotencyKey = sanitizePlainText(body.idempotencyKey, 96);
  const scopedIdempotencyKey = rawIdempotencyKey
    ? `${rawIdempotencyKey}:${hashOrderPayload({
        normalizedItems,
        couponCode,
        paymentMethod,
        giftNote,
        shipping: { fullName, mobile, email, pin, city, state, address },
      })}`
    : "";

  if (scopedIdempotencyKey) {
    pruneExpiredIdempotency();
    const cached = idempotencyStore.get(scopedIdempotencyKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(cached.payload);
    }
  }

  // TODO: Validate single-use CB258-* voucher status against Supabase vouchers table when configured.
  const pricing = calculateOrderTotals({
    items: normalizedItems,
    couponCode,
    paymentMethod,
    usedVoucherCodes,
  });

  const orderId = generateOrderId();
  const isMetro = classifyMetroCity(city, pin);
  const eta = isMetro ? "2–4 business days" : "4–6 business days";
  const amountPaise = Math.max(100, pricing.totalPaise);

  const issuedVoucher = pricing.hasDuo ? generateCashbackVoucherCode() : null;

  const razorpayKeyId =
    process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;

  let demoMode = true;
  let razorpayOrder: {
    id: string;
    amount: number;
    currency: string;
    receipt: string;
  } = {
    id: `order_demo_${crypto.randomBytes(5).toString("hex")}`,
    amount: amountPaise,
    currency: "INR",
    receipt: orderId,
  };

  if (razorpayKeyId && razorpaySecret && paymentMethod !== "cod") {
    try {
      const authHeader = Buffer.from(
        `${razorpayKeyId}:${razorpaySecret}`
      ).toString("base64");
      const rzpResponse = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: orderId,
          notes: {
            customer_name: fullName,
            mobile,
            coupon: pricing.appliedCouponCode ?? "none",
            gift_to: giftNote?.recipientName ?? "",
          },
        }),
      });

      if (rzpResponse.ok) {
        const rzpData = (await rzpResponse.json()) as {
          id: string;
          amount: number;
          currency: string;
          receipt: string;
        };
        razorpayOrder = rzpData;
        demoMode = false;
      }
    } catch {
      // Fall back to Demo Mode order envelope if Razorpay unreachable
    }
  }

  // TODO: Persist order record and mark redeemed CB258 voucher in Supabase when SUPABASE_SERVICE_ROLE_KEY is set.
  // TODO: Send transactional order receipt email via Resend when RESEND_API_KEY is set.

  const responsePayload = {
    ok: true,
    demoMode,
    orderId,
    eta,
    paymentMethod,
    pricing,
    giftNote,
    shipping: {
      fullName,
      mobile,
      email,
      pin,
      city,
      state,
      address,
    },
    issuedVoucher,
    razorpayKeyId: razorpayKeyId ?? null,
    razorpayOrder,
    createdAt: new Date().toISOString(),
  };

  if (scopedIdempotencyKey) {
    idempotencyStore.set(scopedIdempotencyKey, {
      expiresAt: Date.now() + 10 * 60 * 1000,
      payload: responsePayload,
    });
  }

  return NextResponse.json(responsePayload);
}
