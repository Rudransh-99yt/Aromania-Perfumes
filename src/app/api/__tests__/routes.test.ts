import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

describe("AROMANIA Next.js API routes", () => {
  it("POST /api/orders/create ignores browser-supplied totals and computes exact server totals", async () => {
    const { POST } = await import("@/app/api/orders/create/route");
    const req = new Request("http://localhost:3000/api/orders/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ id: "white-oud", size: "50ml", qty: 1 }],
        couponCode: "AROMANIA10",
        paymentMethod: "upi",
        // Malicious client override attempt
        total: 1,
        amount: 100,
        shipping: {
          fullName: "Aarav Mehta",
          mobile: "9876543210",
          email: "aarav@gmail.com",
          pin: "400050",
          city: "Mumbai",
          state: "Maharashtra",
          address: "14 Pali Hill, Bandra West",
        },
      }),
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    // 349 - 35 (10%) = 314; UPI 5% of 314 = 16; + 79 shipping = 377
    expect(data.pricing.subtotal).toBe(349);
    expect(data.pricing.promoDiscount).toBe(35);
    expect(data.pricing.upiDiscount).toBe(16);
    expect(data.pricing.shippingFee).toBe(79);
    expect(data.pricing.total).toBe(377);
    expect(data.razorpayOrder.amount).toBe(37700);
    expect(data.orderId).toMatch(/^ARM-2026-[A-Z0-9]{4}$/);
  });

  it("POST /api/orders/create rejects invalid Indian mobile numbers", async () => {
    const { POST } = await import("@/app/api/orders/create/route");
    const req = new Request("http://localhost:3000/api/orders/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ id: "white-oud", size: "50ml", qty: 1 }],
        paymentMethod: "card",
        shipping: {
          fullName: "Test User",
          mobile: "1234567890",
          email: "test@gmail.com",
          pin: "400050",
          city: "Mumbai",
          state: "Maharashtra",
          address: "Test Street",
        },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("GET /api/pincode/[pin] validates PIN format and uses fallback when upstream fails", async () => {
    const { GET } = await import("@/app/api/pincode/[pin]/route");

    const badReq = new NextRequest("http://localhost:3000/api/pincode/123");
    const badRes = await GET(badReq, { params: Promise.resolve({ pin: "123" }) });
    expect(badRes.status).toBe(400);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("Offline network"));

    const okReq = new NextRequest("http://localhost:3000/api/pincode/400050");
    const okRes = await GET(okReq, {
      params: Promise.resolve({ pin: "400050" }),
    });
    const okJson = await okRes.json();

    expect(okRes.status).toBe(200);
    expect(okJson.city).toBe("Mumbai");
    expect(okJson.isMetro).toBe(true);
    expect(okJson.eta).toBe("2–4 business days");
    fetchSpy.mockRestore();
  });

  it("POST /api/webhooks/razorpay verifies HMAC SHA-256 signature accurately", async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_secret_aromania";
    const { POST } = await import("@/app/api/webhooks/razorpay/route");

    const payload = JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: { id: "pay_test123", order_id: "order_test" } } },
    });

    const validSig = crypto
      .createHmac("sha256", "test_secret_aromania")
      .update(payload)
      .digest("hex");

    const badReq = new Request("http://localhost:3000/api/webhooks/razorpay", {
      method: "POST",
      headers: { "x-razorpay-signature": "bad_sig" },
      body: payload,
    });
    const badRes = await POST(badReq);
    expect(badRes.status).toBe(401);

    const goodReq = new Request("http://localhost:3000/api/webhooks/razorpay", {
      method: "POST",
      headers: { "x-razorpay-signature": validSig },
      body: payload,
    });
    const goodRes = await POST(goodReq);
    const goodData = await goodRes.json();
    expect(goodRes.status).toBe(200);
    expect(goodData.verified).toBe(true);

    delete process.env.RAZORPAY_WEBHOOK_SECRET;
  });

  it("POST /api/otp/send and /api/otp/verify accept 1234 in Demo Mode and reject invalid codes", async () => {
    const { POST: sendOtp } = await import("@/app/api/otp/send/route");
    const { POST: verifyOtp } = await import("@/app/api/otp/verify/route");

    const sendReq = new Request("http://localhost:3000/api/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: "9876543210", email: "user@gmail.com" }),
    });
    const sendRes = await sendOtp(sendReq);
    const sendJson = await sendRes.json();
    expect(sendRes.status).toBe(200);
    expect(sendJson.demoMode).toBe(true);

    const badVerify = await verifyOtp(
      new Request("http://localhost:3000/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: "9876543210", otp: "9999" }),
      })
    );
    expect(badVerify.status).toBe(400);

    const goodVerify = await verifyOtp(
      new Request("http://localhost:3000/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile: "9876543210",
          otp: "1234",
          token: sendJson.token,
        }),
      })
    );
    const goodJson = await goodVerify.json();
    expect(goodVerify.status).toBe(200);
    expect(goodJson.verified).toBe(true);
  });

  it("POST /api/orders/create validates Duo/Trio/Vault6 slot counts and issues CB258 voucher server-side", async () => {
    const { POST } = await import("@/app/api/orders/create/route");
    const validShipping = {
      fullName: "Aarav Mehta",
      mobile: "9876543210",
      email: "aarav@gmail.com",
      pin: "400050",
      city: "Mumbai",
      state: "Maharashtra",
      address: "14 Pali Hill, Bandra West",
    };

    // Wrong slot count for Trio must reject with 400
    const badTrioRes = await POST(
      new Request("http://localhost:3000/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            {
              id: "discovery-trio",
              size: "trio",
              qty: 1,
              duoSelection: ["white-oud", "black-aura"],
            },
          ],
          paymentMethod: "card",
          shipping: validShipping,
        }),
      })
    );
    expect(badTrioRes.status).toBe(400);

    // Valid Trio computes exact ₹369 + ₹79 shipping = ₹448 and emits CB258-* voucher
    const goodTrioRes = await POST(
      new Request("http://localhost:3000/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            {
              id: "discovery-trio",
              size: "trio",
              qty: 1,
              duoSelection: ["white-oud", "vanilla-coffee", "black-aura"],
            },
          ],
          paymentMethod: "card",
          shipping: validShipping,
        }),
      })
    );
    const trioData = await goodTrioRes.json();
    expect(goodTrioRes.status).toBe(200);
    expect(trioData.pricing.subtotal).toBe(369);
    expect(trioData.pricing.total).toBe(448);
    expect(trioData.issuedVoucher).toMatch(/^CB258-[A-Z0-9]{4}$/);

    // Valid Vault 6 computes exact ₹649 (free shipping >= ₹599) and emits CB258-* voucher
    const goodVault6Res = await POST(
      new Request("http://localhost:3000/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            {
              id: "discovery-vault6",
              size: "vault6",
              qty: 1,
              duoSelection: [
                "white-oud",
                "vanilla-coffee",
                "black-aura",
                "floral-bloom",
                "fresh-breeze",
                "silky-smooth",
              ],
            },
          ],
          paymentMethod: "card",
          shipping: validShipping,
        }),
      })
    );
    const vault6Data = await goodVault6Res.json();
    expect(goodVault6Res.status).toBe(200);
    expect(vault6Data.pricing.subtotal).toBe(649);
    expect(vault6Data.pricing.shippingFee).toBe(0);
    expect(vault6Data.pricing.total).toBe(649);
    expect(vault6Data.issuedVoucher).toMatch(/^CB258-[A-Z0-9]{4}$/);

    // Conflicting discovery tray id vs size must fail with 400
    const mismatchRes = await POST(
      new Request("http://localhost:3000/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            {
              id: "discovery-vault6",
              size: "trio",
              qty: 1,
              duoSelection: ["white-oud", "vanilla-coffee", "black-aura"],
            },
          ],
          paymentMethod: "card",
          shipping: validShipping,
        }),
      })
    );
    expect(mismatchRes.status).toBe(400);
  });
});
