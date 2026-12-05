import fs from "node:fs";
import path from "node:path";
import {
  BottleSize,
  EDITORIAL_CAMPAIGNS,
  FRAGRANCE_MAP,
  FragranceId,
  SHOPPABLE_REELS,
} from "@/config/storeConfig";

export interface ResolvedCampaignSlide {
  id: string;
  eyebrow: string;
  scentName: string;
  headline: string;
  subtitle: string;
  fragranceId: FragranceId;
  imageSrc: string;
  ctaLabel: string;
}

export interface HeroCarouselSlide {
  id:
    | "black-aura"
    | "floral-bloom"
    | "fresh-breeze"
    | "vanilla-coffee"
    | "silky-smooth"
    | "white-oud";
  fragranceId: FragranceId;
  title: string;
  secondaryLabel: string;
  eyebrow: string;
  caption: string;
  primaryImageSrc: string;
  crestTopText: string;
  crestHighlight: string;
  crestBottomText: string;
  ambientHex: string;
}

export interface ResolvedShoppableReel {
  id: string;
  title: string;
  handle: string;
  caption: string;
  duration: string;
  fragranceId: FragranceId;
  size: BottleSize;
  posterImage: string;
  videoSrc: string | null;
}

function publicAssetExists(relPath: string): boolean {
  const full = path.join(process.cwd(), "public", relPath.replace(/^\//, ""));
  return fs.existsSync(full);
}

export function resolveHeroCarouselSlides(): HeroCarouselSlide[] {
  const firstExisting = (candidates: string[]) =>
    candidates.find((c) => publicAssetExists(c)) ?? candidates[candidates.length - 1];

  return [
    {
      id: "black-aura",
      fragranceId: "black-aura",
      title: "After Dark",
      secondaryLabel: "Black Aura",
      eyebrow: "DATE WEAR • 25% EXTRAIT",
      caption:
        "Nutmeg, cardamom, aged agarwood, and Haitian vetiver built to linger past midnight.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/hero-1-black-aura.png",
        FRAGRANCE_MAP["black-aura"].lifestyleImage,
      ]),
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(205, 214, 226, 0.16)",
    },
    {
      id: "floral-bloom",
      fragranceId: "floral-bloom",
      title: "Midnight Rose",
      secondaryLabel: "Floral Bloom",
      eyebrow: "SOFT FLORAL • 25% EXTRAIT",
      caption:
        "Dewy peony, mandarin orange, Damask rose, and creamy sandalwood.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/hero-2-floral-bloom.png",
        FRAGRANCE_MAP["floral-bloom"].lifestyleImage,
      ]),
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(232, 160, 180, 0.18)",
    },
    {
      id: "fresh-breeze",
      fragranceId: "fresh-breeze",
      title: "Crisp Horizon",
      secondaryLabel: "Fresh Breeze",
      eyebrow: "DAYTIME FRESH • 25% EXTRAIT",
      caption:
        "Chilled grapefruit zest, crushed mint, white jasmine, and crisp cedarwood.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/hero-3-fresh-breeze.png",
        FRAGRANCE_MAP["fresh-breeze"].lifestyleImage,
      ]),
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(143, 211, 255, 0.18)",
    },
    {
      id: "vanilla-coffee",
      fragranceId: "vanilla-coffee",
      title: "Velvet Roast",
      secondaryLabel: "Vanilla Coffee",
      eyebrow: "EVENING GOURMAND • 25% EXTRAIT",
      caption:
        "Dark roasted coffee beans, spiced cinnamon, praline, and Madagascar vanilla.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/hero-4-vanilla-coffee.png",
        FRAGRANCE_MAP["vanilla-coffee"].lifestyleImage,
      ]),
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(218, 152, 72, 0.20)",
    },
    {
      id: "silky-smooth",
      fragranceId: "silky-smooth",
      title: "Satin Amber",
      secondaryLabel: "Silky Smooth",
      eyebrow: "SENSUAL WARMTH • 25% EXTRAIT",
      caption:
        "Luminous saffron, spun ambergris, Virginia cedar, and warm cashmeran.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/hero-5-silky-smooth.png",
        FRAGRANCE_MAP["silky-smooth"].lifestyleImage,
      ]),
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(236, 178, 148, 0.19)",
    },
    {
      id: "white-oud",
      fragranceId: "white-oud",
      title: "Smoked Atelier",
      secondaryLabel: "White Oud",
      eyebrow: "SIGNATURE OUD • 25% EXTRAIT",
      caption:
        "Bright artemisia citrus, sweet tobacco, golden amber, and noble oud.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/hero-6-white-oud.png",
        FRAGRANCE_MAP["white-oud"].lifestyleImage,
      ]),
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(212, 175, 55, 0.20)",
    },
  ];
}

export function resolveCampaignSlides(): ResolvedCampaignSlide[] {
  return EDITORIAL_CAMPAIGNS.map((slide) => ({
    id: slide.id,
    eyebrow: slide.eyebrow,
    scentName: FRAGRANCE_MAP[slide.fragranceId]?.name ?? slide.headline,
    headline: slide.headline,
    subtitle: slide.subtitle,
    fragranceId: slide.fragranceId,
    imageSrc: publicAssetExists(slide.preferredBannerPath)
      ? slide.preferredBannerPath
      : slide.fallbackBannerPath,
    ctaLabel: slide.ctaLabel,
  }));
}

export function resolveShoppableReels(
  campaigns: ResolvedCampaignSlide[]
): ResolvedShoppableReel[] {
  return SHOPPABLE_REELS.map((reel, idx) => {
    const campaignFallback = campaigns[idx % campaigns.length]?.imageSrc;
    return {
      id: reel.id,
      title: reel.title,
      handle: reel.handle,
      caption: reel.caption,
      duration: reel.duration,
      fragranceId: reel.fragranceId,
      size: reel.size,
      posterImage: publicAssetExists(reel.posterImage)
        ? reel.posterImage
        : campaignFallback || reel.posterImage,
      videoSrc: publicAssetExists(reel.preferredVideoPath)
        ? reel.preferredVideoPath
        : null,
    };
  });
}
