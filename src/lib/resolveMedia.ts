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
  id: "after-dark" | "vanilla-coffee" | "floral-bloom" | "white-oud";
  variant: "couple-split" | "full-campaign";
  fragranceId: FragranceId;
  title: string;
  secondaryLabel?: string;
  eyebrow: string;
  caption: string;
  primaryImageSrc: string;
  bottleImageSrc?: string;
  crestTopText?: string;
  crestHighlight?: string;
  crestBottomText?: string;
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
      id: "after-dark",
      variant: "couple-split",
      fragranceId: "black-aura",
      title: "After Dark",
      secondaryLabel: "Black Aura",
      eyebrow: "DATE WEAR • 25% EXTRAIT",
      caption:
        "Smoked agarwood, cardamom, and Haitian vetiver crafted to linger past midnight.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/couple-hero.png",
        "/images/campaigns/banner-1.png",
      ]),
      bottleImageSrc: FRAGRANCE_MAP["black-aura"].heroImage,
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(212, 175, 55, 0.16)",
    },
    {
      id: "vanilla-coffee",
      variant: "full-campaign",
      fragranceId: "vanilla-coffee",
      title: "Vanilla Coffee",
      eyebrow: "WARM GOURMAND • 12H LONGEVITY",
      caption:
        "Dark roasted espresso, spiced cinnamon, and creamy Madagascar vanilla.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/banner-1.png",
        FRAGRANCE_MAP["vanilla-coffee"].lifestyleImage,
      ]),
      crestTopText: "UP TO",
      crestHighlight: "35%",
      crestBottomText: "OFF",
      ambientHex: "rgba(201, 138, 62, 0.18)",
    },
    {
      id: "floral-bloom",
      variant: "full-campaign",
      fragranceId: "floral-bloom",
      title: "Floral Bloom",
      eyebrow: "PEONY & DAMASK ROSE • 25% EXTRAIT",
      caption:
        "Dewy peony and mandarin orange blooming into velvety Damask rose and sandalwood.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/banner-2.png",
        FRAGRANCE_MAP["floral-bloom"].lifestyleImage,
      ]),
      ambientHex: "rgba(218, 138, 156, 0.16)",
    },
    {
      id: "white-oud",
      variant: "full-campaign",
      fragranceId: "white-oud",
      title: "White Oud",
      eyebrow: "SMOKED OUD & AMBER • 25% EXTRAIT",
      caption:
        "Crisp artemisia citrus melting into sweet tobacco, warm amber, and noble oud.",
      primaryImageSrc: firstExisting([
        "/images/campaigns/banner-3.png",
        FRAGRANCE_MAP["white-oud"].lifestyleImage,
      ]),
      ambientHex: "rgba(212, 175, 55, 0.16)",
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
