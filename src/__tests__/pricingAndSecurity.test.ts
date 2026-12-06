import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { FRAGRANCES, STORE_CONFIG } from "@/config/storeConfig";
import {
  resolveHeroCarouselSlides,
  resolveShoppableReels,
} from "@/lib/resolveMedia";
import { calculateOrderTotals, CartItem, makeSingleItemKey } from "@/lib/pricing";

describe("Phase 0 & Phase 4: Asset Integrity, Pricing Math & Backend Security", () => {
  it("verifies every mapped local image path in STORE_CONFIG exists on disk under /public", () => {
    const publicDir = path.resolve(process.cwd(), "public");
    expect(
      fs.existsSync(
        path.join(publicDir, STORE_CONFIG.assets.testersBanner.replace(/^\//, ""))
      )
    ).toBe(true);

    for (const sku of FRAGRANCES) {
      const pathsToCheck = [
        sku.heroImage,
        sku.notesImage,
        sku.lifestyleImage,
        ...sku.gallery.map((g) => g.src),
      ];
      for (const rel of pathsToCheck) {
        const full = path.join(publicDir, rel.replace(/^\//, ""));
        expect(fs.existsSync(full), `Missing asset: ${rel}`).toBe(true);
      }
    }

    const heroSlides = resolveHeroCarouselSlides();
    expect(heroSlides).toHaveLength(6);
    expect(heroSlides.map((s) => s.primaryImageSrc)).toEqual([
      "/images/campaigns/hero-1-black-aura.webp",
      "/images/campaigns/hero-2-floral-bloom.webp",
      "/images/campaigns/hero-3-fresh-breeze.webp",
      "/images/campaigns/hero-4-vanilla-coffee.webp",
      "/images/campaigns/hero-5-silky-smooth.webp",
      "/images/campaigns/hero-6-white-oud.webp",
    ]);
    for (const heroSlide of heroSlides) {
      const primaryFull = path.join(
        publicDir,
        heroSlide.primaryImageSrc.replace(/^\//, "")
      );
      expect(
        fs.existsSync(primaryFull),
        `Missing hero slide asset: ${heroSlide.primaryImageSrc}`
      ).toBe(true);
    }

    const reels = resolveShoppableReels();
    for (const reel of reels) {
      const full = path.join(publicDir, reel.posterImage.replace(/^\//, ""));
      expect(fs.existsSync(full), `Missing reel poster: ${reel.posterImage}`).toBe(true);
    }
  });

  it("verifies CB258 cashback eligibility (requires a 50ml bottle), 5% UPI vs +₹59 COD math", () => {
    const tenMlOnly: CartItem[] = [
      {
        key: makeSingleItemKey("white-oud", "10ml"),
        kind: "single",
        id: "white-oud",
        size: "10ml",
        qty: 2,
      },
    ];

    const denied = calculateOrderTotals({
      items: tenMlOnly,
      couponCode: "CB258-99XY",
      paymentMethod: "upi",
    });
    expect(denied.appliedCouponCode).toBeNull();
    expect(denied.promoDiscount).toBe(0);
    expect(denied.couponError).toContain("50ml");

    const fiftyMlCart: CartItem[] = [
      {
        key: makeSingleItemKey("white-oud", "50ml"),
        kind: "single",
        id: "white-oud",
        size: "50ml",
        qty: 2,
      },
    ];

    // 2x 50ml = 698; CB258 = -258 -> 440; UPI 5% of 440 = 22 -> 418; free shipping (>=599)
    const upiTotals = calculateOrderTotals({
      items: fiftyMlCart,
      couponCode: "CB258-99XY",
      paymentMethod: "upi",
    });
    expect(upiTotals.appliedCouponCode).toBe("CB258-99XY");
    expect(upiTotals.promoDiscount).toBe(258);
    expect(upiTotals.upiDiscount).toBe(22);
    expect(upiTotals.shippingFee).toBe(0);
    expect(upiTotals.total).toBe(418);
    expect(upiTotals.totalPaise).toBe(41800);

    // Same cart with COD: 698 - 258 = 440 + 59 COD = 499
    const codTotals = calculateOrderTotals({
      items: fiftyMlCart,
      couponCode: "CB258-99XY",
      paymentMethod: "cod",
    });
    expect(codTotals.codFee).toBe(59);
    expect(codTotals.upiDiscount).toBe(0);
    expect(codTotals.total).toBe(499);
    expect(codTotals.totalPaise).toBe(49900);
  });

  it("POST /api/orders/create ignores tampered client prices, rejects negative/float qty, sanitizes XSS, and honors idempotencyKey", async () => {
    const { POST } = await import("@/app/api/orders/create/route");

    // 1. Rejects negative / float / >10 quantities
    const badQtyRes = await POST(
      new Request("http://localhost:3000/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [{ id: "white-oud", size: "50ml", qty: -2 }],
          paymentMethod: "card",
          shipping: {
            fullName: "Aarav Kapoor",
            mobile: "9876543210",
            email: "aarav@gmail.com",
            pin: "400050",
            city: "Mumbai",
            state: "Maharashtra",
            address: "14 Pali Hill",
          },
        }),
      })
    );
    expect(badQtyRes.status).toBe(400);

    const floatQtyRes = await POST(
      new Request("http://localhost:3000/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [{ id: "white-oud", size: "50ml", qty: 1.5 }],
          paymentMethod: "card",
          shipping: {
            fullName: "Aarav Kapoor",
            mobile: "9876543210",
            email: "aarav@gmail.com",
            pin: "400050",
            city: "Mumbai",
            state: "Maharashtra",
            address: "14 Pali Hill",
          },
        }),
      })
    );
    expect(floatQtyRes.status).toBe(400);

    // 2. Ignores tampered client total, strips HTML/script tags, and returns identical order for duplicate idempotencyKey
    const idempotencyKey = `test-idem-${Date.now()}`;
    const orderPayload = {
      idempotencyKey,
      items: [{ id: "vanilla-coffee", size: "50ml", qty: 1 }],
      couponCode: "AROMANIA10",
      paymentMethod: "upi",
      total: 1,
      amount: 100,
      giftNote: {
        enabled: true,
        recipientName: "<b>Riya</b><script>alert(1)</script>",
        message: "Happy Birthday <img src=x onerror=alert(1)>",
      },
      shipping: {
        fullName: "Aarav <script>x</script>Kapoor",
        mobile: "9876543210",
        email: "aarav@gmail.com",
        pin: "400050",
        city: "Mumbai",
        state: "Maharashtra",
        address: "14 Pali Hill <script>bad()</script> Bandra West",
      },
    };

    const firstRes = await POST(
      new Request("http://localhost:3000/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      })
    );
    const firstData = await firstRes.json();
    expect(firstRes.status).toBe(200);
    expect(firstData.pricing.total).toBe(377);
    expect(firstData.razorpayOrder.amount).toBe(37700);
    expect(firstData.giftNote.recipientName).toBe("Riya");
    expect(firstData.giftNote.message).toBe("Happy Birthday");
    expect(firstData.shipping.address).not.toContain("<script>");

    const dupRes = await POST(
      new Request("http://localhost:3000/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      })
    );
    const dupData = await dupRes.json();
    expect(dupRes.status).toBe(200);
    expect(dupData.orderId).toBe(firstData.orderId);
  });

  it("POST /api/payments/verify validates HMAC-SHA256 signature over serverOrderId|razorpay_payment_id", async () => {
    process.env.RAZORPAY_KEY_SECRET = "rzp_test_secret_aromania";
    const { POST } = await import("@/app/api/payments/verify/route");

    const serverOrderId = "order_RzpTest123";
    const paymentId = "pay_RzpTest456";
    const validSig = crypto
      .createHmac("sha256", "rzp_test_secret_aromania")
      .update(`${serverOrderId}|${paymentId}`)
      .digest("hex");

    const tampered = await POST(
      new Request("http://localhost:3000/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serverOrderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: validSig.slice(0, -1) + (validSig.endsWith("a") ? "b" : "a"),
        }),
      })
    );
    expect(tampered.status).toBe(401);

    const valid = await POST(
      new Request("http://localhost:3000/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serverOrderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: validSig,
        }),
      })
    );
    const validData = await valid.json();
    expect(valid.status).toBe(200);
    expect(validData.verified).toBe(true);

    delete process.env.RAZORPAY_KEY_SECRET;
  });

  it("POST /api/webhooks/razorpay rejects a 1-byte tampered raw payload and deduplicates x-razorpay-event-id", async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_aromania_strict";
    const { POST } = await import("@/app/api/webhooks/razorpay/route");

    const rawPayload = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: { id: "pay_wh_001", order_id: "order_wh_001", amount: 34900 },
        },
      },
    });
    const validSig = crypto
      .createHmac("sha256", "whsec_aromania_strict")
      .update(rawPayload)
      .digest("hex");

    // 1-byte tampered payload (34900 -> 34901) with original signature MUST fail with 401
    const oneByteTampered = rawPayload.replace("34900", "34901");
    const tamperedRes = await POST(
      new Request("http://localhost:3000/api/webhooks/razorpay", {
        method: "POST",
        headers: {
          "x-razorpay-signature": validSig,
          "x-razorpay-event-id": "evt_tampered_1",
        },
        body: oneByteTampered,
      })
    );
    expect(tamperedRes.status).toBe(401);

    // Valid event processed once
    const eventId = `evt_unique_${Date.now()}`;
    const firstRes = await POST(
      new Request("http://localhost:3000/api/webhooks/razorpay", {
        method: "POST",
        headers: {
          "x-razorpay-signature": validSig,
          "x-razorpay-event-id": eventId,
        },
        body: rawPayload,
      })
    );
    const firstJson = await firstRes.json();
    expect(firstRes.status).toBe(200);
    expect(firstJson.verified).toBe(true);
    expect(firstJson.handled).toBe(true);

    // Duplicate eventId returns 200 duplicate without re-processing
    const dupRes = await POST(
      new Request("http://localhost:3000/api/webhooks/razorpay", {
        method: "POST",
        headers: {
          "x-razorpay-signature": validSig,
          "x-razorpay-event-id": eventId,
        },
        body: rawPayload,
      })
    );
    const dupJson = await dupRes.json();
    expect(dupRes.status).toBe(200);
    expect(dupJson.duplicate).toBe(true);
    expect(dupJson.handled).toBe(false);

    delete process.env.RAZORPAY_WEBHOOK_SECRET;
  });

  it("POST /api/otp/verify enforces max 5 failed attempts lockout and GET /api/pincode/[pin] uses 4s timeout fallback", async () => {
    const { POST: sendOtp } = await import("@/app/api/otp/send/route");
    const { POST: verifyOtp } = await import("@/app/api/otp/verify/route");
    const { GET: lookupPin } = await import("@/app/api/pincode/[pin]/route");

    const testMobile = "9876500099";
    const sendRes = await sendOtp(
      new Request("http://localhost:3000/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: testMobile, email: "otp@gmail.com" }),
      })
    );
    const { token } = await sendRes.json();

    // 5 failed attempts
    for (let i = 0; i < 5; i++) {
      const failRes = await verifyOtp(
        new Request("http://localhost:3000/api/otp/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mobile: testMobile, otp: "9999", token }),
        })
      );
      expect(failRes.status).toBe(400);
    }

    // 6th attempt even with 1234 should be rate-limited (429)
    const lockedRes = await verifyOtp(
      new Request("http://localhost:3000/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: testMobile, otp: "1234", token }),
      })
    );
    expect(lockedRes.status).toBe(429);

    // Calling /api/otp/send while locked must NOT clear lockout (429)
    const resendWhileLocked = await sendOtp(
      new Request("http://localhost:3000/api/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: testMobile, email: "otp@gmail.com" }),
      })
    );
    expect(resendWhileLocked.status).toBe(429);

    // Pincode fallback works cleanly when upstream times out
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("Timeout"));
    const pinRes = await lookupPin(
      new NextRequest("http://localhost:3000/api/pincode/560001"),
      { params: Promise.resolve({ pin: "560001" }) }
    );
    const pinJson = await pinRes.json();
    expect(pinRes.status).toBe(200);
    expect(pinJson.city).toBe("Bengaluru");
    expect(pinJson.isMetro).toBe(true);
    fetchSpy.mockRestore();
  });

  it("handles Demo Mode missing env keys, isolates cross-buyer idempotency keys, and rejects malformed JSON types with 400", async () => {
    const { POST: createOrder } = await import("@/app/api/orders/create/route");
    const { POST: sendOtp } = await import("@/app/api/otp/send/route");
    const { POST: verifyOtp } = await import("@/app/api/otp/verify/route");
    const { POST: verifyPayment } = await import("@/app/api/payments/verify/route");
    const { POST: razorpayWebhook } = await import("@/app/api/webhooks/razorpay/route");
    const { GET: lookupPin } = await import("@/app/api/pincode/[pin]/route");

    // 1. Missing env keys never crash or 500
    delete process.env.RAZORPAY_KEY_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;

    const demoPayRes = await verifyPayment(
      new Request("http://localhost:3000/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          demoMode: true,
          serverOrderId: "order_demo_12345",
          razorpay_payment_id: "pay_demo_12345",
        }),
      })
    );
    expect(demoPayRes.status).toBe(200);

    const noSecretWebhookRes = await razorpayWebhook(
      new Request("http://localhost:3000/api/webhooks/razorpay", {
        method: "POST",
        body: "{}",
      })
    );
    expect(noSecretWebhookRes.status).toBe(503);

    // 2. PIN 110001 and 751001 resolve cleanly in offline fallback
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("Offline"));
    const pin110Res = await lookupPin(
      new NextRequest("http://localhost:3000/api/pincode/110001"),
      { params: Promise.resolve({ pin: "110001" }) }
    );
    const pin110Json = await pin110Res.json();
    expect(pin110Res.status).toBe(200);
    expect(pin110Json.city).toBe("New Delhi");

    const pin751Res = await lookupPin(
      new NextRequest("http://localhost:3000/api/pincode/751001"),
      { params: Promise.resolve({ pin: "751001" }) }
    );
    expect(pin751Res.status).toBe(200);
    fetchSpy.mockRestore();

    // 3. Malformed JSON primitives & type confusion return 400 (never 500)
    for (const [handler, body] of [
      [createOrder, "null"],
      [createOrder, JSON.stringify({ items: [null], shipping: { mobile: 9876543210 } })],
      [sendOtp, JSON.stringify({ mobile: 9876543210 })],
      [verifyOtp, JSON.stringify({ mobile: 9876543210, otp: 1234 })],
      [verifyPayment, "null"],
    ] as const) {
      const r = await handler(
        new Request("http://localhost:3000/api/test", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
        })
      );
      expect(r.status).toBe(400);
    }

    // 4. Cross-buyer idempotency key collision never leaks first buyer's order/PII
    const sharedKey = "idem-shared-key-test";
    const buyerA = await createOrder(
      new Request("http://localhost:3000/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: sharedKey,
          items: [{ id: "white-oud", size: "50ml", qty: 1 }],
          shipping: {
            fullName: "Buyer Alpha",
            mobile: "9876543210",
            email: "alpha@gmail.com",
            pin: "400050",
            city: "Mumbai",
            state: "Maharashtra",
            address: "Alpha Street 101",
          },
        }),
      })
    );
    const buyerB = await createOrder(
      new Request("http://localhost:3000/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: sharedKey,
          items: [{ id: "white-oud", size: "50ml", qty: 1 }],
          shipping: {
            fullName: "Buyer Beta",
            mobile: "9876543211",
            email: "beta@gmail.com",
            pin: "110001",
            city: "New Delhi",
            state: "Delhi",
            address: "Beta Road 202",
          },
        }),
      })
    );
    const jsonA = await buyerA.json();
    const jsonB = await buyerB.json();
    expect(buyerA.status).toBe(200);
    expect(buyerB.status).toBe(200);
    expect(jsonA.orderId).not.toBe(jsonB.orderId);
    expect(jsonB.shipping.fullName).toBe("Buyer Beta");
  });
});
