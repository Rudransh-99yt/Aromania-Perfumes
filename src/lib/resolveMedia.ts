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
    | "vanilla-coffee"
    | "floral-bloom"
    | "white-oud"
    | "fresh-breeze"
    | "silky-smooth";
  fragranceId: FragranceId;
  title: string;
  secondaryLabel: string;
  eyebrow: string;
  caption: string;
  primaryImageSrc: string;
  bottleImageSrc: string;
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
        "Smoked agarwood, cardamom, and Haitian vetiver crafted to linger past midnight.",
      primaryImageSrc: firstExisting(["/images/campaigns/couple-hero.png"]),
      bottleImageSrc: FRAGRANCE_MAP["black-aura"].heroImage,
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(205, 214, 226, 0.16)",
    },
    {
      id: "vanilla-coffee",
      fragranceId: "vanilla-coffee",
      title: "Velvet Roast",
      secondaryLabel: "Vanilla Coffee",
      eyebrow: "EVENING GOURMAND • 25% EXTRAIT",
      caption:
        "Dark roasted espresso, spiced cinnamon, and creamy Madagascar vanilla.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/vanilla-hero.png",
        "/images/campaigns/banner-1.png",
      ]),
      bottleImageSrc: FRAGRANCE_MAP["vanilla-coffee"].heroImage,
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(218, 152, 72, 0.20)",
    },
    {
      id: "floral-bloom",
      fragranceId: "floral-bloom",
      title: "Midnight Rose",
      secondaryLabel: "Floral Bloom",
      eyebrow: "SOFT FLORAL • 25% EXTRAIT",
      caption:
        "Dewy peony and mandarin orange blooming into velvety Damask rose and sandalwood.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/floral-hero.png",
        FRAGRANCE_MAP["floral-bloom"].lifestyleImage,
      ]),
      bottleImageSrc: FRAGRANCE_MAP["floral-bloom"].heroImage,
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(232, 160, 180, 0.19)",
    },
    {
      id: "white-oud",
      fragranceId: "white-oud",
      title: "Smoked Atelier",
      secondaryLabel: "White Oud",
      eyebrow: "SIGNATURE OUD • 25% EXTRAIT",
      caption:
        "Crisp artemisia citrus melting into sweet tobacco, warm amber, and noble oud.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/oud-hero.png",
        FRAGRANCE_MAP["white-oud"].lifestyleImage,
      ]),
      bottleImageSrc: FRAGRANCE_MAP["white-oud"].heroImage,
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(212, 175, 55, 0.20)",
    },
    {
      id: "fresh-breeze",
      fragranceId: "fresh-breeze",
      title: "Crisp Horizon",
      secondaryLabel: "Fresh Breeze",
      eyebrow: "DAYTIME FRESH • 25% EXTRAIT",
      caption:
        "Chilled grapefruit zest, crushed mint, and crisp cedarwood built for bright Indian heat.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/fresh-hero.png",
        FRAGRANCE_MAP["fresh-breeze"].lifestyleImage,
      ]),
      bottleImageSrc: FRAGRANCE_MAP["fresh-breeze"].heroImage,
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(143, 211, 255, 0.18)",
    },
    {
      id: "silky-smooth",
      fragranceId: "silky-smooth",
      title: "Satin Amber",
      secondaryLabel: "Silky Smooth",
      eyebrow: "SENSUAL WARMTH • 25% EXTRAIT",
      caption:
        "Luminous saffron, spun ambergris, and warm cashmeran draped gently on skin.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/silky-hero.png",
        FRAGRANCE_MAP["silky-smooth"].lifestyleImage,
      ]),
      bottleImageSrc: FRAGRANCE_MAP["silky-smooth"].heroImage,
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(236, 178, 148, 0.19)",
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
