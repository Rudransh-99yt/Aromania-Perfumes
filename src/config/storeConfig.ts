export type FragranceId =
  | "white-oud"
  | "vanilla-coffee"
  | "black-aura"
  | "floral-bloom"
  | "fresh-breeze"
  | "silky-smooth";

export type BottleSize = "50ml" | "10ml";
export type TrayPackSize = "duo" | "trio" | "vault6";
export type CartItemSize = BottleSize | TrayPackSize;

export type QuizOccasion =
  | "everyday"
  | "office-summer"
  | "evening-date"
  | "gifting";

export type QuizVibe =
  | "warm-sweet"
  | "crisp-citrus"
  | "woody-bold"
  | "soft-floral";

export type GalleryImageKind =
  | "hero"
  | "box"
  | "notes"
  | "comparison"
  | "benefits"
  | "lifestyle";

export interface ProductGalleryImage {
  src: string;
  label: string;
  kind: GalleryImageKind;
}

export interface SpritzMistPalette {
  primary: string;
  secondary: string;
  highlight?: string;
  smokeHex?: string;
  smokeSecondaryHex?: string;
  auraRgba: string;
  shockwaveHex: string;
}

export interface HeroWordmarkConfig {
  wordLeft: string;
  wordRight: string;
  leftSize: string;
  rightSize: string;
  leftTracking: string;
  rightTracking: string;
  leftWeight?: number;
  rightWeight?: number;
  rightItalic: boolean;
  gradient: string;
  accentHex: string;
  glowShadow: string;
  opacity: number;
}

export interface FragranceSKU {
  id: FragranceId;
  name: string;
  badge: string;
  shortVibe: string;
  family: string;
  boxAccords: string;
  longevity: string;
  concentration: string;
  fitSummary: string;
  story: string;
  notes: {
    top: string[];
    heart: string[];
    base: string[];
  };
  liquidTopColor: string;
  liquidBottomColor: string;
  spotlightGlow: string;
  labelAccent: string;
  /** Exact pastel wrap label hex matching real 10ml testers */
  testerLabelColor: string;
  occasions: QuizOccasion[];
  vibes: QuizVibe[];
  /** Verified real imagery in /public/images/<slug>/ */
  heroImage: string;
  notesImage: string;
  boxImage: string;
  lifestyleImage: string;
  gallery: ProductGalleryImage[];
  heroWordmark: HeroWordmarkConfig;
  mistColors: SpritzMistPalette;
}

export interface EditorialCampaignSlide {
  id: string;
  eyebrow: string;
  headline: string;
  subtitle: string;
  fragranceId: FragranceId;
  preferredBannerPath: string;
  fallbackBannerPath: string;
  ctaLabel: string;
}

export interface ShoppableReelItem {
  id: string;
  title: string;
  handle: string;
  caption: string;
  duration: string;
  fragranceId: FragranceId;
  size: BottleSize;
  posterImage: string;
  preferredVideoPath: string;
}

export interface CustomerReview {
  id: string;
  author: string;
  city: string;
  scent: string;
  rating: number;
  title?: string;
  quote: string;
  verifiedSource: string;
  dateLabel?: string;
}

export const STORE_CONFIG = {
  brand: {
    name: "AROMANIA",
    tagline: "Essence of Elegance",
    instagramHandle: "@aromania_perfumes_",
    instagramUrl: "https://instagram.com/aromania_perfumes_",
    positioning: "Luxury-inspired Extrait de Parfum",
    concentration: "25% Oil Concentration",
    longevityHighlight: "Up to 12-hour skin longevity",
    climateNote: "Built for Indian weather",
    // Replace with live client WhatsApp Business number via NEXT_PUBLIC_WHATSAPP_NUMBER
    whatsappNumber:
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210",
    supportEmail: "concierge@aromania.in",
    supportHours: "Mon – Sat, 10:00 AM – 7:00 PM IST",
    // Replace with live client studio address before production launch
    studioAddress:
      "AROMANIA House, Suite 402, Linking Road, Bandra West, Mumbai 400050",
    amazonStoreNote: "Also Available On Amazon.in",
  },
  pricing: {
    "50ml": 349,
    "50mlMrp": 499,
    "10ml": 129,
    "10mlMrp": 199,
    duo: 258,
    duoMrp: 398,
    trio: 369,
    trioMrp: 597,
    vault6: 649,
    vault6Mrp: 1194,
  },
  shipping: {
    freeAbove: 599,
    standardFee: 79,
    dispatchWindow: "24–48 hours",
    metroEta: "2–4 business days",
    nonMetroEta: "4–6 business days",
    panIndiaEta: "3–6 business days",
  },
  payment: {
    upiDiscountRate: 0.05,
    codFee: 59,
  },
  coupons: {
    demoPromoCode: "AROMANIA10",
    demoPromoDiscountRate: 0.1,
    cashbackPrefix: "CB258-",
    cashbackAmount: 258,
  },
  assets: {
    testersBanner: "/images/testers-banner.png",
  },
  storageKeys: {
    cart: "aromania_cart_v1",
    vouchers: "aromania_vouchers",
    giftNote: "aromania_gift_note_v1",
    customReviews: "aromania_reviews_v1",
  },
} as const;

export const TRAY_PACK_SPECS: Record<
  TrayPackSize,
  {
    size: TrayPackSize;
    label: string;
    shortLabel: string;
    slotCount: number;
    price: number;
    mrp: number;
    discountLabel: string;
    savingsLabel: string;
    productId: "discovery-duo" | "discovery-trio" | "discovery-vault6";
    cartTitle: string;
  }
> = {
  duo: {
    size: "duo",
    label: "Duo (2)",
    shortLabel: "2-Vial Duo",
    slotCount: 2,
    price: 258,
    mrp: 398,
    discountLabel: "35% OFF",
    savingsLabel: "100% Cashback • ₹258 Voucher",
    productId: "discovery-duo",
    cartTitle: "2-Tester Discovery Duo",
  },
  trio: {
    size: "trio",
    label: "Trio (3)",
    shortLabel: "3-Vial Trio",
    slotCount: 3,
    price: 369,
    mrp: 597,
    discountLabel: "38% OFF",
    savingsLabel: "Save ₹18 + ₹258 Bottle Credit",
    productId: "discovery-trio",
    cartTitle: "3-Tester Discovery Trio",
  },
  vault6: {
    size: "vault6",
    label: "All 6 Vault",
    shortLabel: "6-Vial Vault Box",
    slotCount: 6,
    price: 649,
    mrp: 1194,
    discountLabel: "46% OFF",
    savingsLabel: "Save ₹125 + ₹258 Bottle Credit",
    productId: "discovery-vault6",
    cartTitle: "All 6 Vault Discovery Box",
  },
};

export const FRAGRANCES: FragranceSKU[] = [
  {
    id: "white-oud",
    name: "White Oud",
    badge: "Bestseller",
    shortVibe: "Citrus • Amber • Oud",
    family: "Citrus • Tobacco • Floral",
    boxAccords: "CITRUS | TOBACCO | FLORAL",
    longevity: "12h Longevity",
    concentration: "25% Extrait",
    fitSummary: "Unisex • All-day signature from boardroom to evening dinners",
    story:
      "Bright artemisia, lemon, and mandarin orange unfold over freesia, patchouli, and black currant before settling into rich sweet tobacco, amber, and skin musk.",
    notes: {
      top: ["Artemisia", "Lemon", "Mandarin Orange"],
      heart: ["Freesia", "Patchouli", "Black Currant"],
      base: ["Tobacco", "Amber", "Musk"],
    },
    liquidTopColor: "#EAD6A6",
    liquidBottomColor: "#AE883E",
    spotlightGlow: "rgba(212, 175, 55, 0.26)",
    labelAccent: "#D4AF37",
    testerLabelColor: "#D8DFB8",
    occasions: ["everyday", "gifting", "office-summer"],
    vibes: ["woody-bold", "crisp-citrus"],
    heroImage: "/images/white-oud/Pasted 05-12-2026 at 10.46.24.png",
    notesImage: "/images/white-oud/Pasted 05-12-2026 at 10.45.51.png",
    boxImage: "/images/white-oud/Pasted 05-12-2026 at 10.45.42.png",
    lifestyleImage: "/images/white-oud/Pasted 05-12-2026 at 10.46.37.png",
    gallery: [
      {
        src: "/images/white-oud/Pasted 05-12-2026 at 10.46.24.png",
        label: "50ml Extrait Flacon",
        kind: "hero",
      },
      {
        src: "/images/white-oud/Pasted 05-12-2026 at 10.45.51.png",
        label: "Olfactory Notes Pyramid",
        kind: "notes",
      },
      {
        src: "/images/white-oud/Pasted 05-12-2026 at 10.45.42.png",
        label: "Presentation Box & Bottle",
        kind: "box",
      },
      {
        src: "/images/white-oud/Pasted 05-12-2026 at 10.46.01.png",
        label: "25% vs 10% Oil Concentration",
        kind: "comparison",
      },
      {
        src: "/images/white-oud/Pasted 05-12-2026 at 10.46.14.png",
        label: "Longevity & Accords",
        kind: "benefits",
      },
      {
        src: "/images/white-oud/Pasted 05-12-2026 at 10.46.37.png",
        label: "Signature Lifestyle",
        kind: "lifestyle",
      },
    ],
    heroWordmark: {
      wordLeft: "WHITE",
      wordRight: "OUD",
      leftSize: "clamp(2.45rem, 4.5vw, 4.4rem)",
      rightSize: "clamp(2.65rem, 4.9vw, 4.8rem)",
      leftTracking: "0.06em",
      rightTracking: "0.26em",
      rightItalic: true,
      gradient: "linear-gradient(135deg, #FBF6EA 0%, #F2E6C8 52%, #D4AF37 100%)",
      accentHex: "#F2E6C8",
      glowShadow: "drop-shadow(0 0 28px rgba(212, 175, 55, 0.28))",
      opacity: 0.6,
    },
    mistColors: {
      primary: "#F6ECD1",
      secondary: "#FFF9EB",
      highlight: "#E5C97B",
      auraRgba: "rgba(246, 236, 209, 0.32)",
      shockwaveHex: "#F6ECD1",
    },
  },
  {
    id: "vanilla-coffee",
    name: "Vanilla Coffee",
    badge: "Bestseller",
    shortVibe: "Warm • Coffee • Spice",
    family: "Warm Spicy • Vanilla • Coffee",
    boxAccords: "WARM SPICY | VANILLA | COFFEE",
    longevity: "12h Longevity",
    concentration: "25% Extrait",
    fitSummary: "Unisex • Evening outings, date nights & cooler evenings",
    story:
      "Crushed cinnamon, cardamom, and ginger give way to roasted praline, candied fruits, and white flowers resting over creamy vanilla, roasted coffee, tonka bean, benzoin, and musk.",
    notes: {
      top: ["Cinnamon", "Cardamom", "Ginger"],
      heart: ["Praline", "Candied Fruits", "White Flowers"],
      base: ["Vanilla", "Roasted Coffee", "Tonka Bean", "Benzoin", "Musk"],
    },
    liquidTopColor: "#A86634",
    liquidBottomColor: "#48210B",
    spotlightGlow: "rgba(184, 114, 58, 0.28)",
    labelAccent: "#C89552",
    testerLabelColor: "#E8D4A2",
    occasions: ["evening-date", "gifting", "everyday"],
    vibes: ["warm-sweet"],
    heroImage: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.45.07.png",
    notesImage: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.44.38.png",
    boxImage: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.44.24.png",
    lifestyleImage: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.45.18.png",
    gallery: [
      {
        src: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.45.07.png",
        label: "50ml Extrait Flacon",
        kind: "hero",
      },
      {
        src: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.44.38.png",
        label: "Olfactory Notes Pyramid",
        kind: "notes",
      },
      {
        src: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.44.24.png",
        label: "Presentation Box & Bottle",
        kind: "box",
      },
      {
        src: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.44.46.png",
        label: "25% vs 10% Oil Concentration",
        kind: "comparison",
      },
      {
        src: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.44.55.png",
        label: "Longevity & Accords",
        kind: "benefits",
      },
      {
        src: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.45.18.png",
        label: "Signature Lifestyle",
        kind: "lifestyle",
      },
    ],
    heroWordmark: {
      wordLeft: "VANILLA",
      wordRight: "COFFEE",
      leftSize: "clamp(2.4rem, 4.4vw, 4.3rem)",
      rightSize: "clamp(2.5rem, 4.6vw, 4.5rem)",
      leftTracking: "-0.02em",
      rightTracking: "0.04em",
      rightItalic: true,
      gradient: "linear-gradient(135deg, #F7DFB8 0%, #E6B87A 55%, #B87938 100%)",
      accentHex: "#E6B87A",
      glowShadow: "drop-shadow(0 0 28px rgba(230, 184, 122, 0.24))",
      opacity: 0.56,
    },
    mistColors: {
      primary: "#E6A756",
      secondary: "#F7DFBA",
      highlight: "#FFF4E0",
      auraRgba: "rgba(230, 167, 86, 0.32)",
      shockwaveHex: "#F7DFBA",
    },
  },
  {
    id: "black-aura",
    name: "Black Aura",
    badge: "Evening / Date Night",
    shortVibe: "Woody • Spicy • Oud",
    family: "Woody • Spicy • Oud",
    boxAccords: "WOODY | SPICY | OUD",
    longevity: "12h Longevity",
    concentration: "25% Extrait",
    fitSummary: "Bold Unisex • After-dark receptions, dinners & statement wear",
    story:
      "Nutmeg, cinnamon, cardamom, and crisp grapefruit ignite an aromatic heart of lavender and aged agarwood over smoky licorice, sandalwood, amber, patchouli, and Haitian vetiver.",
    notes: {
      top: ["Nutmeg", "Cinnamon", "Cardamom", "Grapefruit"],
      heart: ["Lavender", "Agarwood"],
      base: [
        "Licorice",
        "Sandalwood",
        "Amber",
        "Patchouli",
        "Haitian Vetiver",
      ],
    },
    liquidTopColor: "#754C29",
    liquidBottomColor: "#241409",
    spotlightGlow: "rgba(205, 214, 226, 0.22)",
    labelAccent: "#C8D0DC",
    testerLabelColor: "#D5DDE5",
    occasions: ["evening-date", "gifting"],
    vibes: ["woody-bold"],
    heroImage: "/images/black-aura/Pasted 05-12-2026 at 10.52.12.png",
    notesImage: "/images/black-aura/Pasted 05-12-2026 at 10.51.41.png",
    boxImage: "/images/black-aura/Pasted 05-12-2026 at 10.51.32.png",
    lifestyleImage: "/images/black-aura/Pasted 05-12-2026 at 10.52.23.png",
    gallery: [
      {
        src: "/images/black-aura/Pasted 05-12-2026 at 10.52.12.png",
        label: "50ml Extrait Flacon",
        kind: "hero",
      },
      {
        src: "/images/black-aura/Pasted 05-12-2026 at 10.51.41.png",
        label: "Olfactory Notes Pyramid",
        kind: "notes",
      },
      {
        src: "/images/black-aura/Pasted 05-12-2026 at 10.51.32.png",
        label: "Presentation Box & Bottle",
        kind: "box",
      },
      {
        src: "/images/black-aura/Pasted 05-12-2026 at 10.51.52.png",
        label: "25% vs 10% Oil Concentration",
        kind: "comparison",
      },
      {
        src: "/images/black-aura/Pasted 05-12-2026 at 10.52.03.png",
        label: "Longevity & Accords",
        kind: "benefits",
      },
      {
        src: "/images/black-aura/Pasted 05-12-2026 at 10.52.23.png",
        label: "Signature Lifestyle",
        kind: "lifestyle",
      },
    ],
    heroWordmark: {
      wordLeft: "BLACK",
      wordRight: "AURA",
      leftSize: "clamp(2.45rem, 4.5vw, 4.4rem)",
      rightSize: "clamp(2.5rem, 4.6vw, 4.5rem)",
      leftTracking: "0.05em",
      rightTracking: "0.2em",
      leftWeight: 500,
      rightWeight: 500,
      rightItalic: false,
      gradient: "linear-gradient(135deg, #EFEBE3 0%, #D6CFC4 48%, #B8964C 100%)",
      accentHex: "#D6CFC4",
      glowShadow: "drop-shadow(0 0 26px rgba(184, 150, 76, 0.24))",
      opacity: 0.54,
    },
    mistColors: {
      primary: "#DDE3EC",
      secondary: "#FFFFFF",
      highlight: "#FFFFFF",
      smokeHex: "#2B2D33",
      smokeSecondaryHex: "#5B616E",
      auraRgba: "rgba(221, 227, 236, 0.28)",
      shockwaveHex: "#DDE3EC",
    },
  },
  {
    id: "floral-bloom",
    name: "Floral Bloom",
    badge: "Romantic / Daily",
    shortVibe: "Floral • Rose • Musk",
    family: "Floral • Fresh • Rose",
    boxAccords: "FLORAL | FRESH | ROSE",
    longevity: "11h Longevity",
    concentration: "25% Extrait",
    fitSummary: "Feminine & Airy • Daytime elegance, brunches & romantic gifting",
    story:
      "Luminous peony, bright citrus, and mandarin orange bloom into lush osmanthus and velvety Damask rose over grounding sandalwood and clean patchouli.",
    notes: {
      top: ["Peony", "Citrus", "Mandarin Orange"],
      heart: ["Osmanthus", "Rose"],
      base: ["Sandalwood", "Patchouli"],
    },
    liquidTopColor: "#E4B89B",
    liquidBottomColor: "#9E6448",
    spotlightGlow: "rgba(218, 166, 134, 0.24)",
    labelAccent: "#DDA886",
    testerLabelColor: "#DFB5D8",
    occasions: ["everyday", "evening-date", "gifting"],
    vibes: ["soft-floral"],
    heroImage: "/images/floral-bloom/Pasted 05-12-2026 at 10.53.46.png",
    notesImage: "/images/floral-bloom/Pasted 05-12-2026 at 10.53.16.png",
    boxImage: "/images/floral-bloom/Pasted 05-12-2026 at 10.52.51.png",
    lifestyleImage: "/images/floral-bloom/Pasted 05-12-2026 at 10.53.58.png",
    gallery: [
      {
        src: "/images/floral-bloom/Pasted 05-12-2026 at 10.53.46.png",
        label: "50ml Extrait Flacon",
        kind: "hero",
      },
      {
        src: "/images/floral-bloom/Pasted 05-12-2026 at 10.53.16.png",
        label: "Olfactory Notes Pyramid",
        kind: "notes",
      },
      {
        src: "/images/floral-bloom/Pasted 05-12-2026 at 10.52.51.png",
        label: "Presentation Box & Bottle",
        kind: "box",
      },
      {
        src: "/images/floral-bloom/Pasted 05-12-2026 at 10.53.28.png",
        label: "25% vs 10% Oil Concentration",
        kind: "comparison",
      },
      {
        src: "/images/floral-bloom/Pasted 05-12-2026 at 10.53.38.png",
        label: "Longevity & Accords",
        kind: "benefits",
      },
      {
        src: "/images/floral-bloom/Pasted 05-12-2026 at 10.53.58.png",
        label: "Signature Lifestyle",
        kind: "lifestyle",
      },
    ],
    heroWordmark: {
      wordLeft: "FLORAL",
      wordRight: "BLOOM",
      leftSize: "clamp(2.4rem, 4.4vw, 4.3rem)",
      rightSize: "clamp(2.45rem, 4.5vw, 4.4rem)",
      leftTracking: "0.04em",
      rightTracking: "0.16em",
      rightItalic: true,
      gradient: "linear-gradient(135deg, #F6DCE5 0%, #E8B8C8 55%, #DFC08D 100%)",
      accentHex: "#E8B8C8",
      glowShadow: "drop-shadow(0 0 28px rgba(232, 184, 200, 0.22))",
      opacity: 0.58,
    },
    mistColors: {
      primary: "#F7A8C8",
      secondary: "#FFE6F0",
      highlight: "#FFFFFF",
      auraRgba: "rgba(247, 168, 200, 0.30)",
      shockwaveHex: "#FFE6F0",
    },
  },
  {
    id: "fresh-breeze",
    name: "Fresh Breeze",
    badge: "Office / Summer",
    shortVibe: "Citrus • Mint • Cedar",
    family: "Citrus • Amber • Woody",
    boxAccords: "CITRUS | AMBER | WOODY",
    longevity: "11h Longevity",
    concentration: "25% Extrait",
    fitSummary: "Unisex • High-heat Indian summers, office & daytime travel",
    story:
      "Chilled grapefruit zest, lemon, crushed mint, and pink pepper cut cleanly through warm Indian humidity over jasmine, nutmeg, ginger, Iso E Super, incense, cedar, vetiver, sandalwood, patchouli, labdanum, and white musk.",
    notes: {
      top: ["Grapefruit", "Lemon", "Mint", "Pink Pepper"],
      heart: ["Jasmine", "Ginger", "Nutmeg", "Iso E Super"],
      base: [
        "Cedarwood",
        "Sandalwood",
        "Vetiver",
        "Patchouli",
        "Incense",
        "Labdanum",
        "White Musk",
      ],
    },
    liquidTopColor: "#C5D0C3",
    liquidBottomColor: "#6B7F71",
    spotlightGlow: "rgba(182, 200, 178, 0.22)",
    labelAccent: "#C2CFC0",
    testerLabelColor: "#9EC7E8",
    occasions: ["office-summer", "everyday"],
    vibes: ["crisp-citrus"],
    heroImage: "/images/fresh-breeze/Pasted 05-12-2026 at 10.43.18.png",
    notesImage: "/images/fresh-breeze/Pasted 05-12-2026 at 10.42.32.png",
    boxImage: "/images/fresh-breeze/Pasted 05-12-2026 at 10.42.01.png",
    lifestyleImage: "/images/fresh-breeze/Pasted 05-12-2026 at 10.43.31.png",
    gallery: [
      {
        src: "/images/fresh-breeze/Pasted 05-12-2026 at 10.43.18.png",
        label: "50ml Extrait Flacon",
        kind: "hero",
      },
      {
        src: "/images/fresh-breeze/Pasted 05-12-2026 at 10.42.32.png",
        label: "Olfactory Notes Pyramid",
        kind: "notes",
      },
      {
        src: "/images/fresh-breeze/Pasted 05-12-2026 at 10.42.01.png",
        label: "Presentation Box & Bottle",
        kind: "box",
      },
      {
        src: "/images/fresh-breeze/Pasted 05-12-2026 at 10.42.45.png",
        label: "25% vs 10% Oil Concentration",
        kind: "comparison",
      },
      {
        src: "/images/fresh-breeze/Pasted 05-12-2026 at 10.43.04.png",
        label: "Longevity & Accords",
        kind: "benefits",
      },
      {
        src: "/images/fresh-breeze/Pasted 05-12-2026 at 10.43.31.png",
        label: "Signature Lifestyle",
        kind: "lifestyle",
      },
    ],
    heroWordmark: {
      wordLeft: "FRESH",
      wordRight: "BREEZE",
      leftSize: "clamp(2.45rem, 4.5vw, 4.4rem)",
      rightSize: "clamp(2.5rem, 4.6vw, 4.5rem)",
      leftTracking: "0.18em",
      rightTracking: "0.02em",
      rightItalic: true,
      gradient: "linear-gradient(135deg, #EBF5FB 0%, #B9D6EA 55%, #8CAEC4 100%)",
      accentHex: "#B9D6EA",
      glowShadow: "drop-shadow(0 0 28px rgba(185, 214, 234, 0.22))",
      opacity: 0.58,
    },
    mistColors: {
      primary: "#8FD3FF",
      secondary: "#EBF8FF",
      highlight: "#FFFFFF",
      auraRgba: "rgba(143, 211, 255, 0.30)",
      shockwaveHex: "#8FD3FF",
    },
  },
  {
    id: "silky-smooth",
    name: "Silky Smooth",
    badge: "Unisex Signature",
    shortVibe: "Woody • Amber • Spicy",
    family: "Woody • Amber • Warm Spicy",
    boxAccords: "WOODY | AMBER | WARM SPICY",
    longevity: "12h Longevity",
    concentration: "25% Extrait",
    fitSummary: "True Unisex • Tailored daily elegance & intimate skin trail",
    story:
      "Luminous saffron threads and bitter almond float over Egyptian jasmine and Virginia cedar before drying down into spun ambergris, ambroxan, musk, and cashmeran.",
    notes: {
      top: ["Saffron", "Bitter Almond"],
      heart: ["Egyptian Jasmine", "Virginia Cedar"],
      base: ["Ambergris", "Woody Notes", "Ambroxan", "Musk", "Cashmeran"],
    },
    liquidTopColor: "#E6D2B1",
    liquidBottomColor: "#A68A62",
    spotlightGlow: "rgba(226, 203, 160, 0.24)",
    labelAccent: "#DEC699",
    testerLabelColor: "#E8C4B4",
    occasions: ["everyday", "office-summer", "gifting"],
    vibes: ["soft-floral", "warm-sweet"],
    heroImage: "/images/silky-smooth/Pasted 05-12-2026 at 10.51.02.png",
    notesImage: "/images/silky-smooth/Pasted 05-12-2026 at 10.50.29.png",
    boxImage: "/images/silky-smooth/Pasted 05-12-2026 at 10.50.02.png",
    lifestyleImage: "/images/silky-smooth/Pasted 05-12-2026 at 10.51.13.png",
    gallery: [
      {
        src: "/images/silky-smooth/Pasted 05-12-2026 at 10.51.02.png",
        label: "50ml Extrait Flacon",
        kind: "hero",
      },
      {
        src: "/images/silky-smooth/Pasted 05-12-2026 at 10.50.29.png",
        label: "Olfactory Notes Pyramid",
        kind: "notes",
      },
      {
        src: "/images/silky-smooth/Pasted 05-12-2026 at 10.50.02.png",
        label: "Presentation Box & Bottle",
        kind: "box",
      },
      {
        src: "/images/silky-smooth/Pasted 05-12-2026 at 10.50.40.png",
        label: "25% vs 10% Oil Concentration",
        kind: "comparison",
      },
      {
        src: "/images/silky-smooth/Pasted 05-12-2026 at 10.50.50.png",
        label: "Longevity & Accords",
        kind: "benefits",
      },
      {
        src: "/images/silky-smooth/Pasted 05-12-2026 at 10.51.13.png",
        label: "Signature Lifestyle",
        kind: "lifestyle",
      },
    ],
    heroWordmark: {
      wordLeft: "SILKY",
      wordRight: "SMOOTH",
      leftSize: "clamp(2.45rem, 4.5vw, 4.4rem)",
      rightSize: "clamp(2.5rem, 4.6vw, 4.5rem)",
      leftTracking: "0.2em",
      rightTracking: "0.01em",
      rightItalic: true,
      gradient: "linear-gradient(135deg, #F8DFD3 0%, #E8B9A4 54%, #C9966E 100%)",
      accentHex: "#E8B9A4",
      glowShadow: "drop-shadow(0 0 28px rgba(232, 185, 164, 0.22))",
      opacity: 0.58,
    },
    mistColors: {
      primary: "#F5A88E",
      secondary: "#FFE1D4",
      highlight: "#FFFFFF",
      auraRgba: "rgba(245, 168, 142, 0.30)",
      shockwaveHex: "#FFE1D4",
    },
  },
];

export const FRAGRANCE_MAP: Record<FragranceId, FragranceSKU> = FRAGRANCES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FragranceId, FragranceSKU>
);

export const EDITORIAL_CAMPAIGNS: EditorialCampaignSlide[] = [
  {
    id: "campaign-vanilla-coffee",
    eyebrow: "EVENING & DATE WEAR",
    headline: "Warmth That Lingers Till Midnight",
    subtitle:
      "Roasted coffee, cinnamon, and velvety vanilla crafted at 25% Extrait concentration for unforgettable evenings.",
    fragranceId: "vanilla-coffee",
    preferredBannerPath: "/images/campaigns/hero-4-vanilla-coffee.png",
    fallbackBannerPath: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.45.18.png",
    ctaLabel: "Explore Vanilla Coffee",
  },
  {
    id: "campaign-floral-bloom",
    eyebrow: "EFFORTLESS ALLURE",
    headline: "Soft Petals. Unforgettable Presence.",
    subtitle:
      "Dewy peony, mandarin orange, and Damask rose anchored by warm sandalwood for graceful all-day sillage.",
    fragranceId: "floral-bloom",
    preferredBannerPath: "/images/campaigns/hero-2-floral-bloom.png",
    fallbackBannerPath: "/images/floral-bloom/Pasted 05-12-2026 at 10.53.58.png",
    ctaLabel: "Explore Floral Bloom",
  },
  {
    id: "campaign-white-oud",
    eyebrow: "THE ROYAL SIGNATURE",
    headline: "25% Extrait. Crafted For Quiet Power.",
    subtitle:
      "Bright artemisia citrus melting into freesia, sweet tobacco, and amber, built to hold through Indian warmth.",
    fragranceId: "white-oud",
    preferredBannerPath: "/images/campaigns/hero-6-white-oud.png",
    fallbackBannerPath: "/images/white-oud/Pasted 05-12-2026 at 10.46.37.png",
    ctaLabel: "Explore White Oud",
  },
];

export const SHOPPABLE_REELS: ShoppableReelItem[] = [
  {
    id: "reel-white-oud",
    title: "Boardroom to Dinner Transition",
    handle: "@aromania_perfumes_",
    caption: "Two sprays of White Oud surviving 11 hours of Mumbai humidity.",
    duration: "0:18",
    fragranceId: "white-oud",
    size: "50ml",
    posterImage: "/images/white-oud/Pasted 05-12-2026 at 10.46.37.png",
    preferredVideoPath: "/videos/reels/reel-1.mp4",
  },
  {
    id: "reel-vanilla-coffee",
    title: "Date Night Layering Ritual",
    handle: "@aromania_perfumes_",
    caption: "Warm espresso, cinnamon, and tonka bean on pulse points.",
    duration: "0:22",
    fragranceId: "vanilla-coffee",
    size: "50ml",
    posterImage: "/images/vanilla-coffee/Pasted 05-12-2026 at 10.45.18.png",
    preferredVideoPath: "/videos/reels/reel-2.mp4",
  },
  {
    id: "reel-black-aura",
    title: "Black Tie & Smoked Oud",
    handle: "@aromania_perfumes_",
    caption: "Agarwood and spiced nutmeg for black-tie evenings.",
    duration: "0:15",
    fragranceId: "black-aura",
    size: "50ml",
    posterImage: "/images/black-aura/Pasted 05-12-2026 at 10.52.23.png",
    preferredVideoPath: "/videos/reels/reel-3.mp4",
  },
  {
    id: "reel-fresh-breeze",
    title: "9 AM Commute Essential",
    handle: "@aromania_perfumes_",
    caption: "Crushed mint, grapefruit, and Iso E Super built for peak summer.",
    duration: "0:19",
    fragranceId: "fresh-breeze",
    size: "50ml",
    posterImage: "/images/fresh-breeze/Pasted 05-12-2026 at 10.43.31.png",
    preferredVideoPath: "/videos/reels/reel-4.mp4",
  },
  {
    id: "reel-silky-smooth",
    title: "The Cashmeran Skin Trail",
    handle: "@aromania_perfumes_",
    caption: "Saffron and ambergris melting effortlessly into evening silk.",
    duration: "0:21",
    fragranceId: "silky-smooth",
    size: "50ml",
    posterImage: "/images/silky-smooth/Pasted 05-12-2026 at 10.51.13.png",
    preferredVideoPath: "/videos/reels/reel-5.mp4",
  },
];

// Personalized scent-specific verified-buyer reviews (demo copy clearly replaceable before live launch)
export const SCENT_REVIEWS: Record<FragranceId, CustomerReview[]> = {
  "white-oud": [
    {
      id: "wo-1",
      author: "Rohan Deshmukh",
      city: "Mumbai",
      scent: "White Oud",
      rating: 5,
      title: "Boardroom poise from 9 AM to 10 PM",
      quote:
        "Opens crisp with mandarin and lemon, then turns into a polished tobacco-amber aura that stays intact on my shirt collar all night.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Nov 2026",
    },
    {
      id: "wo-2",
      author: "Karanveer Gill",
      city: "Chandigarh",
      scent: "White Oud",
      rating: 5,
      title: "Smooth oud without the harsh sting",
      quote:
        "Most affordable ouds smell medicinal. White Oud balances freesia and patchouli so cleanly that colleagues constantly ask what I wear.",
      verifiedSource: "Amazon.in Verified",
      dateLabel: "Nov 2026",
    },
    {
      id: "wo-3",
      author: "Vikramaditya Rao",
      city: "Hyderabad",
      scent: "White Oud",
      rating: 5,
      title: "Redeemed my ₹258 tester voucher on this",
      quote:
        "Tried the 10ml tester first in the Discovery Duo and immediately upgraded to the 50ml bottle. Paid just ₹91 after cashback.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Oct 2026",
    },
    {
      id: "wo-4",
      author: "Nikhil Subramanian",
      city: "Bengaluru",
      scent: "White Oud",
      rating: 4,
      title: "Rich amber base in humid weather",
      quote:
        "Two sprays on pulse points give solid 10-hour skin wear and zero headache in AC offices.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Oct 2026",
    },
  ],
  "vanilla-coffee": [
    {
      id: "vc-1",
      author: "Ananya Nair",
      city: "Bengaluru",
      scent: "Vanilla Coffee",
      rating: 5,
      title: "True dark-roast espresso and praline",
      quote:
        "Smells like freshly ground coffee beans drizzled with spiced cardamom and Madagascar vanilla, with zero cheap synthetic sugar bite.",
      verifiedSource: "Amazon.in Verified",
      dateLabel: "Nov 2026",
    },
    {
      id: "vc-2",
      author: "Sana Mirza",
      city: "Lucknow",
      scent: "Vanilla Coffee",
      rating: 5,
      title: "Gourmand perfection for date nights",
      quote:
        "The cinnamon and benzoin dry-down feels warm and magnetic past midnight. Easily outperforms designer bottles triple the price.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Nov 2026",
    },
    {
      id: "vc-3",
      author: "Niharika Sen",
      city: "Kolkata",
      scent: "Vanilla Coffee",
      rating: 5,
      title: "Heavy glass bottle & addicting scent trail",
      quote:
        "Leaves the coziest vanilla-tonka scent on wool scarves and jackets even the next morning.",
      verifiedSource: "Amazon.in Verified",
      dateLabel: "Oct 2026",
    },
    {
      id: "vc-4",
      author: "Devika Malhotra",
      city: "New Delhi",
      scent: "Vanilla Coffee",
      rating: 5,
      title: "My winter & evening staple",
      quote:
        "Sprayed before a dinner in Khan Market and got two compliments within twenty minutes. Creamiest coffee note ever.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Oct 2026",
    },
  ],
  "black-aura": [
    {
      id: "ba-1",
      author: "Kabir Malhotra",
      city: "New Delhi",
      scent: "Black Aura",
      rating: 5,
      title: "Unbeatable evening presence",
      quote:
        "Nutmeg, cardamom, and dark agarwood project strongly right out of the bottle. Wore it to a sangeet and friends immediately wanted the link.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Nov 2026",
    },
    {
      id: "ba-2",
      author: "Arjun Verma",
      city: "Jaipur",
      scent: "Black Aura",
      rating: 5,
      title: "Smoky agarwood & vetiver depth",
      quote:
        "That Haitian vetiver and licorice dry-down smells dark, tailored, and unmistakably high-concentration Extrait.",
      verifiedSource: "Amazon.in Verified",
      dateLabel: "Nov 2026",
    },
    {
      id: "ba-3",
      author: "Pranav Kulkarni",
      city: "Mumbai",
      scent: "Black Aura",
      rating: 5,
      title: "My go-to date night signature",
      quote:
        "Spicy opening settles smoothly with lavender and sandalwood. Two sprays last straight through late-night drives.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Oct 2026",
    },
    {
      id: "ba-4",
      author: "Zoya Khan",
      city: "Pune",
      scent: "Black Aura",
      rating: 4,
      title: "Rich, bold, and commanding",
      quote:
        "Bought it as a gift for my brother and kept stealing sprays myself. Very refined amber-patchouli trail.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Oct 2026",
    },
  ],
  "floral-bloom": [
    {
      id: "fb-1",
      author: "Tanya Kapoor",
      city: "Gurugram",
      scent: "Floral Bloom",
      rating: 5,
      title: "Dewy rose balanced with creamy sandalwood",
      quote:
        "Opens sparkling with mandarin and fresh peony without ever turning overly sweet. The sandalwood base keeps it composed all afternoon.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Nov 2026",
    },
    {
      id: "fb-2",
      author: "Ishita Chatterjee",
      city: "New Delhi",
      scent: "Floral Bloom",
      rating: 5,
      title: "Effortless elegance & gorgeous gifting",
      quote:
        "Ordered with the complimentary gold-foil card for my sister. She wears Floral Bloom daily to university and still smells fresh by evening.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Nov 2026",
    },
    {
      id: "fb-3",
      author: "Aadhya Sharma",
      city: "Jaipur",
      scent: "Floral Bloom",
      rating: 5,
      title: "Osmanthus and Damask rose done right",
      quote:
        "Feels like walking through a sunlit garden after rain. Doesn't fade in 2 hours like regular floral mists.",
      verifiedSource: "Amazon.in Verified",
      dateLabel: "Oct 2026",
    },
    {
      id: "fb-4",
      author: "Rhea D'Souza",
      city: "Goa",
      scent: "Floral Bloom",
      rating: 4,
      title: "Romantic daytime signature",
      quote:
        "Soft, airy, and polished. Great projection during brunch without choking out the table.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Oct 2026",
    },
  ],
  "fresh-breeze": [
    {
      id: "frb-1",
      author: "Meera Krishnan",
      city: "Chennai",
      scent: "Fresh Breeze",
      rating: 5,
      title: "Built for 36-degree coastal humidity",
      quote:
        "Grapefruit, crushed mint, and pink pepper feel icy cold on application, and the vetiver-Iso E Super base survives Chennai heat cleanly.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Nov 2026",
    },
    {
      id: "frb-2",
      author: "Devansh Shah",
      city: "Ahmedabad",
      scent: "Fresh Breeze",
      rating: 5,
      title: "Sharpest office perfume under ₹500",
      quote:
        "Usually citrus scents disappear before lunch. Fresh Breeze stays noticeably woody-fresh through my 7 PM commute home.",
      verifiedSource: "Amazon.in Verified",
      dateLabel: "Nov 2026",
    },
    {
      id: "frb-3",
      author: "Aditya Nair",
      city: "Kochi",
      scent: "Fresh Breeze",
      rating: 5,
      title: "Clean, athletic, and crisp",
      quote:
        "Love the subtle ginger and cedarwood warmth underneath the lemon burst. Never smells like synthetic room spray.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Oct 2026",
    },
    {
      id: "frb-4",
      author: "Siddharth Rao",
      city: "Hyderabad",
      scent: "Fresh Breeze",
      rating: 4,
      title: "My daily 9 AM staple",
      quote:
        "Keeps me feeling sharp in crowded metro rides and closed conference rooms alike.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Oct 2026",
    },
  ],
  "silky-smooth": [
    {
      id: "ss-1",
      author: "Siddharth Joshi",
      city: "Pune",
      scent: "Silky Smooth",
      rating: 5,
      title: "Magnetic saffron & ambergris dry-down",
      quote:
        "That pairing of saffron, Egyptian jasmine, and airy ambroxan leaves an unmistakable luxury aura every time you walk past.",
      verifiedSource: "Amazon.in Verified",
      dateLabel: "Nov 2026",
    },
    {
      id: "ss-2",
      author: "Priya Menon",
      city: "Kochi",
      scent: "Silky Smooth",
      rating: 5,
      title: "Our shared unisex house signature",
      quote:
        "Cashmeran and Virginia cedar smell crisp on my husband and softly sweet-ambery on my skin. We are already on our second 50ml bottle.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Nov 2026",
    },
    {
      id: "ss-3",
      author: "Nandini Bose",
      city: "Kolkata",
      scent: "Silky Smooth",
      rating: 5,
      title: "Subtle bitter almond & airy musk",
      quote:
        "Clings to skin for a full 12 hours without screaming. Easily the most refined scent in the AROMANIA lineup.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Oct 2026",
    },
    {
      id: "ss-4",
      author: "Varun Mehra",
      city: "Mumbai",
      scent: "Silky Smooth",
      rating: 5,
      title: "Compliment magnet in fine dining",
      quote:
        "Projects a luminous warm-amber veil that people notice when hugging or greeting you.",
      verifiedSource: "Verified Buyer",
      dateLabel: "Oct 2026",
    },
  ],
};

// TODO: Replace with verified client reviews before live launch
export const CUSTOMER_REVIEWS: CustomerReview[] = [
  SCENT_REVIEWS["white-oud"][0],
  SCENT_REVIEWS["vanilla-coffee"][0],
  SCENT_REVIEWS["black-aura"][0],
  SCENT_REVIEWS["fresh-breeze"][0],
  SCENT_REVIEWS["silky-smooth"][0],
  SCENT_REVIEWS["floral-bloom"][0],
  SCENT_REVIEWS["white-oud"][2],
  SCENT_REVIEWS["vanilla-coffee"][2],
  SCENT_REVIEWS["black-aura"][1],
  SCENT_REVIEWS["silky-smooth"][1],
  SCENT_REVIEWS["fresh-breeze"][1],
  SCENT_REVIEWS["floral-bloom"][1],
  SCENT_REVIEWS["white-oud"][1],
  SCENT_REVIEWS["vanilla-coffee"][1],
  SCENT_REVIEWS["black-aura"][2],
];

export const QUIZ_OCCASIONS: {
  id: QuizOccasion;
  label: string;
  subtitle: string;
}[] = [
  {
    id: "everyday",
    label: "Everyday Signature",
    subtitle: "Effortless all-day poise",
  },
  {
    id: "office-summer",
    label: "Office & Summer",
    subtitle: "Crisp in Indian humidity",
  },
  {
    id: "evening-date",
    label: "Evening & Date Night",
    subtitle: "Warm trail after dusk",
  },
  {
    id: "gifting",
    label: "Gifting",
    subtitle: "Universal signature appeal",
  },
];

export const QUIZ_VIBES: {
  id: QuizVibe;
  label: string;
  subtitle: string;
}[] = [
  {
    id: "warm-sweet",
    label: "Warm & Sweet",
    subtitle: "Roasted coffee, vanilla & saffron",
  },
  {
    id: "crisp-citrus",
    label: "Crisp & Citrus",
    subtitle: "Chilled grapefruit, mint & cedar",
  },
  {
    id: "woody-bold",
    label: "Woody & Bold",
    subtitle: "Smoked agarwood, spice & tobacco",
  },
  {
    id: "soft-floral",
    label: "Soft & Floral",
    subtitle: "Damask rose, peony & jasmine",
  },
];

export function recommendFragrances(
  occasion: QuizOccasion,
  vibe: QuizVibe
): { primary: FragranceSKU; backup: FragranceSKU; rationale: string } {
  const matrix: Record<
    QuizOccasion,
    Record<QuizVibe, { primary: FragranceId; backup: FragranceId; rationale: string }>
  > = {
    everyday: {
      "warm-sweet": {
        primary: "silky-smooth",
        backup: "vanilla-coffee",
        rationale:
          "Airy saffron and ambergris for day, deepened with roasted espresso.",
      },
      "crisp-citrus": {
        primary: "fresh-breeze",
        backup: "white-oud",
        rationale:
          "Chilled grapefruit and mint paired with clean citrus-amber poise.",
      },
      "woody-bold": {
        primary: "white-oud",
        backup: "black-aura",
        rationale:
          "Bright mandarin and sweet tobacco balanced by dark smoked agarwood.",
      },
      "soft-floral": {
        primary: "floral-bloom",
        backup: "silky-smooth",
        rationale:
          "Dewy peony and Damask rose anchored by warm jasmine and cashmeran.",
      },
    },
    "office-summer": {
      "warm-sweet": {
        primary: "silky-smooth",
        backup: "white-oud",
        rationale:
          "Tailored saffron and cedar elegance suited for warm air-conditioned days.",
      },
      "crisp-citrus": {
        primary: "fresh-breeze",
        backup: "white-oud",
        rationale:
          "Sharp Iso E Super and vetiver built to outlast peak Indian humidity.",
      },
      "woody-bold": {
        primary: "white-oud",
        backup: "fresh-breeze",
        rationale:
          "Poised citrus-tobacco authority paired with chilled mint freshness.",
      },
      "soft-floral": {
        primary: "floral-bloom",
        backup: "silky-smooth",
        rationale:
          "Luminous osmanthus and rose petals drying down to soft skin musk.",
      },
    },
    "evening-date": {
      "warm-sweet": {
        primary: "vanilla-coffee",
        backup: "silky-smooth",
        rationale:
          "Roasted arabica, praline, and vanilla warmth crafted for close evenings.",
      },
      "crisp-citrus": {
        primary: "white-oud",
        backup: "fresh-breeze",
        rationale:
          "Crisp artemisia lemon melting into sweet tobacco after sundown.",
      },
      "woody-bold": {
        primary: "black-aura",
        backup: "white-oud",
        rationale:
          "Spiced nutmeg, lavender, and smoked agarwood with commanding depth.",
      },
      "soft-floral": {
        primary: "floral-bloom",
        backup: "vanilla-coffee",
        rationale:
          "Velvet Damask rose and sandalwood paired with warm gourmand spice.",
      },
    },
    gifting: {
      "warm-sweet": {
        primary: "vanilla-coffee",
        backup: "silky-smooth",
        rationale:
          "Our beloved toasted coffee-vanilla bestseller beside an effortless unisex classic.",
      },
      "crisp-citrus": {
        primary: "fresh-breeze",
        backup: "white-oud",
        rationale:
          "Universally admired citrus-cedar freshness alongside our signature extrait.",
      },
      "woody-bold": {
        primary: "white-oud",
        backup: "black-aura",
        rationale:
          "Timeless golden amber versatility paired with rare smoked agarwood.",
      },
      "soft-floral": {
        primary: "floral-bloom",
        backup: "silky-smooth",
        rationale:
          "Refined peony and rose bouquets complemented by ambergris warmth.",
      },
    },
  };

  const match = matrix[occasion][vibe];
  return {
    primary: FRAGRANCE_MAP[match.primary],
    backup: FRAGRANCE_MAP[match.backup],
    rationale: match.rationale,
  };
}
