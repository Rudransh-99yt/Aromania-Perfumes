import fs from "node:fs";
import path from "node:path";
import {
  BottleSize,
  EDITORIAL_CAMPAIGNS,
  FRAGRANCE_MAP,
  FragranceId,
  SHOPPABLE_REELS,
  STORE_CONFIG,
} from "@/config/storeConfig";

export interface ResolvedCampaignSlide {
  id: string;
  eyebrow: string;
  headline: string;
  subtitle: string;
  fragranceId: FragranceId;
  imageSrc: string;
  ctaLabel: string;
}

export interface EditorialDeckCard {
  id: string;
  title: string;
  subtitle: string;
  imageSrc: string;
  targetType: "fragrance" | "discovery";
  fragranceId?: FragranceId;
  focusTop?: boolean;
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

export function resolveEditorialDeckCards(): EditorialDeckCard[] {
  const firstExisting = (candidates: string[]) =>
    candidates.find((c) => publicAssetExists(c)) ?? candidates[candidates.length - 1];

  return [
    {
      id: "deck-discovery",
      title: "10ml Testers",
      subtitle: "Try 2 From ₹258",
      imageSrc: firstExisting([STORE_CONFIG.assets.testersBanner]),
      targetType: "discovery",
    },
    {
      id: "deck-black-aura",
      title: "Black Aura",
      subtitle: "Smoked Agarwood",
      imageSrc: FRAGRANCE_MAP["black-aura"].heroImage,
      targetType: "fragrance",
      fragranceId: "black-aura",
    },
    {
      id: "deck-vanilla-coffee",
      title: "Vanilla Coffee",
      subtitle: "Roasted Espresso & Tonka",
      imageSrc: firstExisting([
        "/images/campaigns/banner-1.png",
        FRAGRANCE_MAP["vanilla-coffee"].lifestyleImage,
      ]),
      targetType: "fragrance",
      fragranceId: "vanilla-coffee",
      focusTop: true,
    },
    {
      id: "deck-floral-bloom",
      title: "Floral Bloom",
      subtitle: "Peony & Damask Rose",
      imageSrc: firstExisting([
        "/images/campaigns/banner-2.png",
        FRAGRANCE_MAP["floral-bloom"].lifestyleImage,
      ]),
      targetType: "fragrance",
      fragranceId: "floral-bloom",
      focusTop: true,
    },
    {
      id: "deck-white-oud",
      title: "White Oud",
      subtitle: "Saffron, Oud & Amber",
      imageSrc: firstExisting([
        "/images/campaigns/banner-3.png",
        FRAGRANCE_MAP["white-oud"].lifestyleImage,
      ]),
      targetType: "fragrance",
      fragranceId: "white-oud",
    },
    {
      id: "deck-fresh-breeze",
      title: "Fresh Breeze",
      subtitle: "Citrus Zest & Jasmine",
      imageSrc: FRAGRANCE_MAP["fresh-breeze"].heroImage,
      targetType: "fragrance",
      fragranceId: "fresh-breeze",
    },
    {
      id: "deck-silky-smooth",
      title: "Silky Smooth",
      subtitle: "Mandarin & Velvet Woods",
      imageSrc: FRAGRANCE_MAP["silky-smooth"].lifestyleImage,
      targetType: "fragrance",
      fragranceId: "silky-smooth",
    },
  ];
}

export function resolveCampaignSlides(): ResolvedCampaignSlide[] {
  return EDITORIAL_CAMPAIGNS.map((slide) => ({
    id: slide.id,
    eyebrow: slide.eyebrow,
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
