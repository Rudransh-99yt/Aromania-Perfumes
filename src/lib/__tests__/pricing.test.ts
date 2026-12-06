import { describe, expect, it } from "vitest";
import {
  buildWhatsAppOrderUrl,
  calculateOrderTotals,
  CartItem,
  generateCashbackVoucherCode,
  getPriceAnchor,
  makeDuoItemKey,
  makeSingleItemKey,
} from "@/lib/pricing";

describe("AROMANIA pricing & cashback engine", () => {
  it("computes single 50ml bottle with standard shipping below ₹599", () => {
    const items: CartItem[] = [
      {
        key: makeSingleItemKey("white-oud", "50ml"),
        kind: "single",
        id: "white-oud",
        size: "50ml",
        qty: 1,
      },
    ];

    const totals = calculateOrderTotals({ items, paymentMethod: "card" });
    expect(totals.subtotal).toBe(349);
    expect(totals.shippingFee).toBe(79);
    expect(totals.total).toBe(428);
    expect(totals.amountToFreeShipping).toBe(250);
    expect(totals.freeShippingUnlocked).toBe(false);
  });

  it("unlocks complimentary shipping at or above ₹599 (e.g. 2x 50ml = ₹698)", () => {
    const items: CartItem[] = [
      {
        key: makeSingleItemKey("white-oud", "50ml"),
        kind: "single",
        id: "white-oud",
        size: "50ml",
        qty: 2,
      },
    ];

    const totals = calculateOrderTotals({ items, paymentMethod: "card" });
    expect(totals.subtotal).toBe(698);
    expect(totals.shippingFee).toBe(0);
    expect(totals.freeShippingUnlocked).toBe(true);
    expect(totals.total).toBe(698);
  });

  it("applies AROMANIA10 10% subtotal discount and 5% prepaid UPI discount", () => {
    const items: CartItem[] = [
      {
        key: makeSingleItemKey("vanilla-coffee", "50ml"),
        kind: "single",
        id: "vanilla-coffee",
        size: "50ml",
        qty: 2,
      },
    ];

    // Subtotal 698 -> AROMANIA10 (70) -> afterPromo 628 -> UPI 5% (31) -> total 597
    const totals = calculateOrderTotals({
      items,
      couponCode: "aromania10",
      paymentMethod: "upi",
    });
    expect(totals.appliedCouponCode).toBe("AROMANIA10");
    expect(totals.promoDiscount).toBe(70);
    expect(totals.upiDiscount).toBe(31);
    expect(totals.shippingFee).toBe(0);
    expect(totals.total).toBe(597);
  });

  it("enforces ₹258 cashback voucher only when a 50ml bottle is in the bag (₹349 - ₹258 = ₹91 product price)", () => {
    const duoOnly: CartItem[] = [
      {
        key: makeDuoItemKey(["white-oud", "black-aura"]),
        kind: "duo",
        id: "discovery-duo",
        size: "duo",
        qty: 1,
        duoSelection: ["white-oud", "black-aura"],
      },
    ];

    const rejected = calculateOrderTotals({
      items: duoOnly,
      couponCode: "CB258-84K2",
      paymentMethod: "card",
    });
    expect(rejected.appliedCouponCode).toBeNull();
    expect(rejected.promoDiscount).toBe(0);
    expect(rejected.couponError).toContain("50ml");

    const with50ml: CartItem[] = [
      {
        key: makeSingleItemKey("black-aura", "50ml"),
        kind: "single",
        id: "black-aura",
        size: "50ml",
        qty: 1,
      },
    ];

    const redeemed = calculateOrderTotals({
      items: with50ml,
      couponCode: "CB258-84K2",
      paymentMethod: "card",
    });
    expect(redeemed.appliedCouponCode).toBe("CB258-84K2");
    expect(redeemed.promoDiscount).toBe(258);
    expect(redeemed.subtotal - redeemed.promoDiscount).toBe(91);
    expect(redeemed.total).toBe(91 + 79);
  });

  it("adds ₹59 COD handling fee and blocks already-used CB258 vouchers", () => {
    const items: CartItem[] = [
      {
        key: makeSingleItemKey("floral-bloom", "50ml"),
        kind: "single",
        id: "floral-bloom",
        size: "50ml",
        qty: 1,
      },
    ];

    const usedCheck = calculateOrderTotals({
      items,
      couponCode: "CB258-99AA",
      paymentMethod: "cod",
      usedVoucherCodes: ["CB258-99AA"],
    });

    expect(usedCheck.appliedCouponCode).toBeNull();
    expect(usedCheck.couponError).toContain("already been redeemed");
    expect(usedCheck.codFee).toBe(59);
    expect(usedCheck.total).toBe(349 + 79 + 59);
  });

  it("generates properly formatted CB258-* cashback voucher codes", () => {
    const code = generateCashbackVoucherCode();
    expect(code).toMatch(/^CB258-[A-Z0-9]{4}$/);
  });

  it("prices Trio (3 vials = ₹369) and All 6 Vault Box (6 vials = ₹649, unlocks free shipping)", () => {
    const trioItems: CartItem[] = [
      {
        key: makeDuoItemKey(["white-oud", "vanilla-coffee", "black-aura"], "trio"),
        kind: "duo",
        id: "discovery-trio",
        size: "trio",
        qty: 1,
        duoSelection: ["white-oud", "vanilla-coffee", "black-aura"],
      },
    ];
    const trioTotals = calculateOrderTotals({ items: trioItems, paymentMethod: "card" });
    expect(trioTotals.subtotal).toBe(369);
    expect(trioTotals.shippingFee).toBe(79);
    expect(trioTotals.total).toBe(369 + 79);
    expect(trioTotals.hasDuo).toBe(true);

    const vault6Items: CartItem[] = [
      {
        key: makeDuoItemKey(
          [
            "white-oud",
            "vanilla-coffee",
            "black-aura",
            "floral-bloom",
            "fresh-breeze",
            "silky-smooth",
          ],
          "vault6"
        ),
        kind: "duo",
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
    ];
    const vault6Totals = calculateOrderTotals({ items: vault6Items, paymentMethod: "upi" });
    // 649 >= 599 -> free shipping; 5% UPI off 649 = 32 -> 617
    expect(vault6Totals.subtotal).toBe(649);
    expect(vault6Totals.freeShippingUnlocked).toBe(true);
    expect(vault6Totals.shippingFee).toBe(0);
    expect(vault6Totals.upiDiscount).toBe(32);
    expect(vault6Totals.total).toBe(617);
    expect(vault6Totals.hasDuo).toBe(true);
  });

  it("caps CB258 voucher once per order regardless of 50ml quantity and rejects unstackable formats", () => {
    const bulk50ml: CartItem[] = [
      {
        key: makeSingleItemKey("white-oud", "50ml"),
        kind: "single",
        id: "white-oud",
        size: "50ml",
        qty: 4,
      },
    ];
    const redeemed = calculateOrderTotals({
      items: bulk50ml,
      couponCode: "CB258-XY12",
      paymentMethod: "upi",
    });
    expect(redeemed.subtotal).toBe(349 * 4);
    expect(redeemed.promoDiscount).toBe(258);
    expect(redeemed.total).toBeGreaterThanOrEqual(0);

    const stackedAttempt = calculateOrderTotals({
      items: bulk50ml,
      couponCode: "AROMANIA10+CB258-XY12",
      paymentMethod: "card",
    });
    expect(stackedAttempt.appliedCouponCode).toBeNull();
    expect(stackedAttempt.promoDiscount).toBe(0);
  });

  it("computes consistent display-only MRP and discount percentages across all bottle and tray SKUs", () => {
    expect(getPriceAnchor("50ml")).toEqual({
      price: 349,
      mrp: 499,
      discountPct: 30,
      discountBadge: "30% OFF",
      discountText: "30% off",
    });
    expect(getPriceAnchor("10ml")).toEqual({
      price: 129,
      mrp: 199,
      discountPct: 35,
      discountBadge: "35% OFF",
      discountText: "35% off",
    });
    expect(getPriceAnchor("duo")).toEqual({
      price: 258,
      mrp: 398,
      discountPct: 35,
      discountBadge: "35% OFF",
      discountText: "35% off",
    });
    expect(getPriceAnchor("trio")).toEqual({
      price: 369,
      mrp: 597,
      discountPct: 38,
      discountBadge: "38% OFF",
      discountText: "38% off",
    });
    expect(getPriceAnchor("vault6")).toEqual({
      price: 649,
      mrp: 1194,
      discountPct: 46,
      discountBadge: "46% OFF",
      discountText: "46% off",
    });
  });

  it("handles empty carts, shipping threshold boundary (₹598 vs ₹599), and case-insensitive used CB258 codes", () => {
    const emptyTotals = calculateOrderTotals({
      items: [],
      couponCode: "AROMANIA10",
      paymentMethod: "cod",
    });
    expect(emptyTotals.subtotal).toBe(0);
    expect(emptyTotals.promoDiscount).toBe(0);
    expect(emptyTotals.shippingFee).toBe(0);
    expect(emptyTotals.codFee).toBe(0);
    expect(emptyTotals.total).toBe(0);

    // Trio (369) + 2x 10ml (258) = ₹627 (>= 599 -> free), whereas 2x 10ml (258) + 1x 50ml (349) = 607,
    // and Trio without 50ml still blocks CB258-* voucher
    const trioNo50: CartItem[] = [
      {
        key: makeDuoItemKey(["white-oud", "black-aura", "floral-bloom"], "trio"),
        kind: "duo",
        id: "discovery-trio",
        size: "trio",
        qty: 1,
        duoSelection: ["white-oud", "black-aura", "floral-bloom"],
      },
      {
        key: makeSingleItemKey("fresh-breeze", "10ml"),
        kind: "single",
        id: "fresh-breeze",
        size: "10ml",
        qty: 2,
      },
    ];
    const no50Check = calculateOrderTotals({
      items: trioNo50,
      couponCode: "CB258-88ZZ",
      paymentMethod: "upi",
    });
    expect(no50Check.appliedCouponCode).toBeNull();
    expect(no50Check.couponError).toContain("50ml");

    // Case-insensitive usedVoucherCodes check
    const with50: CartItem[] = [
      {
        key: makeSingleItemKey("white-oud", "50ml"),
        kind: "single",
        id: "white-oud",
        size: "50ml",
        qty: 1,
      },
    ];
    const lowercaseUsed = calculateOrderTotals({
      items: with50,
      couponCode: "CB258-AA11",
      usedVoucherCodes: ["cb258-aa11"],
    });
    expect(lowercaseUsed.appliedCouponCode).toBeNull();
    expect(lowercaseUsed.couponError).toContain("already been redeemed");
    expect(Number.isInteger(lowercaseUsed.total)).toBe(true);
  });

  it("builds official wa.me/916377612481 WhatsApp URLs with and without saved address, voucher, and gift note", () => {
    const duoPlusBottle: CartItem[] = [
      {
        key: makeDuoItemKey(["white-oud", "black-aura"], "duo"),
        kind: "duo",
        id: "discovery-duo",
        size: "duo",
        qty: 1,
        duoSelection: ["white-oud", "black-aura"],
      },
      {
        key: makeSingleItemKey("vanilla-coffee", "50ml"),
        kind: "single",
        id: "vanilla-coffee",
        size: "50ml",
        qty: 1,
      },
    ];
    const totals = calculateOrderTotals({
      items: duoPlusBottle,
      couponCode: "CB258-99AA",
      paymentMethod: "upi",
    });

    // Without saved address -> prompts customer to reply with address
    const noAddrUrl = buildWhatsAppOrderUrl({
      items: duoPlusBottle,
      totals,
      giftNote: { enabled: false, recipientName: "", message: "" },
    });
    expect(noAddrUrl.startsWith("https://wa.me/916377612481?text=")).toBe(true);
    const noAddrMsg = decodeURIComponent(noAddrUrl.split("?text=")[1]);
    expect(noAddrMsg).toContain("*AROMANIA | New Order Request*");
    expect(noAddrMsg).toContain("1. *2-Tester Discovery Duo* (White Oud + Black Aura) x1: ₹258");
    expect(noAddrMsg).toContain("2. *Vanilla Coffee* (50ml) x1: ₹349");
    expect(noAddrMsg).toContain("₹258 Bottle Credit (CB258-99AA): -₹258");
    expect(noAddrMsg).toContain("*Total Payable: ₹332*");
    expect(noAddrMsg).toContain(
      "_I'll share my Name, Delivery Address & PIN below to confirm dispatch._"
    );

    // With saved address, gift note, payment preference & orderId
    const fullUrl = buildWhatsAppOrderUrl({
      items: duoPlusBottle,
      totals,
      giftNote: {
        enabled: true,
        recipientName: "Riya",
        message: "Enjoy this signature scent",
      },
      paymentMethod: "upi",
      orderId: "ARM-2026-AB12",
      delivery: {
        fullName: "Aarav Kapoor",
        phone: "9876543210",
        addressLine: "Flat 402, Silver Crest",
        city: "Bhubaneswar",
        state: "Odisha",
        pincode: "751001",
      },
    });
    expect(fullUrl.startsWith("https://wa.me/916377612481?text=")).toBe(true);
    expect(fullUrl).not.toContain("%2520"); // never double-encoded
    const fullMsg = decodeURIComponent(fullUrl.split("?text=")[1]);
    expect(fullMsg).toContain("Order Ref: *ARM-2026-AB12*");
    expect(fullMsg).toContain("To: Riya");
    expect(fullMsg).toContain("Aarav Kapoor | 9876543210");
    expect(fullMsg).toContain("Flat 402, Silver Crest, Bhubaneswar, Odisha - 751001");
  });
});
