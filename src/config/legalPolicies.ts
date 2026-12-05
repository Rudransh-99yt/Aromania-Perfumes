import { STORE_CONFIG } from "@/config/storeConfig";

export type PolicyKey =
  | "privacy"
  | "terms"
  | "refund"
  | "shipping"
  | "contact";

export interface PolicyDocument {
  key: PolicyKey;
  title: string;
  subtitle: string;
  sections: Array<{ heading: string; body: string }>;
}

export const LEGAL_POLICIES: Record<PolicyKey, PolicyDocument> = {
  privacy: {
    key: "privacy",
    title: "Privacy Policy",
    subtitle: "How AROMANIA safeguards your personal and payment details.",
    sections: [
      {
        heading: "Information We Collect",
        body: `When you browse or place an order on ${STORE_CONFIG.brand.name}, we collect only the details necessary to fulfill your fragrance order: your full name, 10-digit Indian mobile number, email address, delivery street address, and PIN code.`,
      },
      {
        heading: "Payment Security & Zero Card Storage",
        body: "All online card and UPI transactions are routed through encrypted, PCI-DSS compliant payment gateways (Razorpay). AROMANIA never stores your raw card number, CVV, or UPI PIN on its servers.",
      },
      {
        heading: "Local Browser Preferences",
        body: "Your shopping bag and 2-Tester ₹258 cashback vouchers are persisted locally in your browser so your selections stay intact across visits. You may clear them anytime from your browser settings.",
      },
      {
        heading: "Data Requests",
        body: `To update or erase your order contact records, write to ${STORE_CONFIG.brand.supportEmail}.`,
      },
    ],
  },
  terms: {
    key: "terms",
    title: "Terms & Conditions",
    subtitle: "Terms governing purchases, pricing, and promotional vouchers.",
    sections: [
      {
        heading: "Authenticity & Craftsmanship",
        body: `${STORE_CONFIG.brand.name} creates luxury-inspired Extrait de Parfum blends formulated at 25% pure oil concentration for Indian weather. All product names and olfactory pyramids describe original AROMANIA compositions.`,
      },
      {
        heading: "Pricing & Promotional Rules",
        body: `All listed prices are in Indian Rupees (INR) inclusive of applicable taxes. The 5% Prepaid UPI Privilege applies automatically on UPI checkouts. Single-use CB258 cashback vouchers generated via the 2-Tester Discovery Duo (₹258) are redeemable once per eligible 50ml Extrait bottle (₹349).`,
      },
      {
        heading: "Order Verification",
        body: "Cash on Delivery orders carry a ₹59 handling and OTP verification fee to minimize fraudulent Return-to-Origin dispatches. We reserve the right to cancel unverified or flagged orders.",
      },
      {
        heading: "Governing Jurisdiction",
        body: "All disputes are subject to the laws of India and the exclusive jurisdiction of courts in Mumbai, Maharashtra.",
      },
    ],
  },
  refund: {
    key: "refund",
    title: "Refund & Cancellation Policy",
    subtitle: "Transparent guidelines for cancellations, transit damage, and refunds.",
    sections: [
      {
        heading: "Order Cancellations",
        body: `Orders may be cancelled prior to dispatch (typically within 12 hours of placement) by contacting our concierge on ${STORE_CONFIG.brand.supportEmail} or WhatsApp with your Order ID.`,
      },
      {
        heading: "Hygiene & Seal Integrity",
        body: "Due to the personal hygiene nature of fine fragrances, opened or sprayed bottles cannot be returned unless received damaged, leaking, or incorrect.",
      },
      {
        heading: "Damaged or Incorrect Parcels",
        body: "If a flacon arrives damaged or shattered in transit, share an unboxing photograph or short video within 48 hours of delivery. We dispatch a complimentary replacement immediately or issue a full refund.",
      },
      {
        heading: "Refund Timeline",
        body: "Approved refunds are initiated within 48 business hours back to your original payment source (UPI, card, or bank account for COD via verified payout link) and typically reflect in 5–7 business days.",
      },
    ],
  },
  shipping: {
    key: "shipping",
    title: "Shipping Policy",
    subtitle: "Pan-India protective dispatch from our fragrance atelier.",
    sections: [
      {
        heading: "Dispatch Window",
        body: `Every bottle is hand-inspected and bubble-cradled for glass safety. Confirmed orders ship within ${STORE_CONFIG.shipping.dispatchWindow} (excluding Sundays and public holidays).`,
      },
      {
        heading: "Delivery Timelines",
        body: `Estimated transit across India is ${STORE_CONFIG.shipping.panIndiaEta}: Metro cities (${STORE_CONFIG.shipping.metroEta}) and Non-Metro / Tier 2–3 pin codes (${STORE_CONFIG.shipping.nonMetroEta}).`,
      },
      {
        heading: "Shipping Charges",
        body: `Complimentary pan-India shipping is automatically unlocked on orders of ₹${STORE_CONFIG.shipping.freeAbove} and above. Orders below ₹${STORE_CONFIG.shipping.freeAbove} carry a flat ₹${STORE_CONFIG.shipping.standardFee} protective courier fee.`,
      },
      {
        heading: "Tracking",
        body: "Tracking details are shared automatically via email and WhatsApp as soon as your courier airway bill is scanned.",
      },
    ],
  },
  contact: {
    key: "contact",
    title: "Contact Us",
    subtitle: "Direct fragrance concierge and order assistance.",
    sections: [
      {
        heading: "Concierge Email",
        body: `${STORE_CONFIG.brand.supportEmail} — Typical response within 4 business hours.`,
      },
      {
        heading: "WhatsApp Fragrance Desk",
        body: `Message +${STORE_CONFIG.brand.whatsappNumber} (${STORE_CONFIG.brand.supportHours}) for scent pairing recommendations, live order status, or bulk gifting inquiries. (Client WhatsApp placeholder configured in storeConfig.ts)`,
      },
      {
        heading: "Instagram",
        body: `Follow ${STORE_CONFIG.brand.instagramHandle} for small-batch drop alerts and fragrance layering guides.`,
      },
      {
        heading: "Registered Studio Address",
        body: STORE_CONFIG.brand.studioAddress,
      },
    ],
  },
};
