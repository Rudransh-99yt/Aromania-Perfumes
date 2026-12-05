import { Navbar } from "@/components/Navbar";
import { EditorialOpeningHero } from "@/components/EditorialOpeningHero";
import { FragranceVaultHero } from "@/components/FragranceVaultHero";
import { DiscoveryTray } from "@/components/DiscoveryTray";
import { ScentFinder } from "@/components/ScentFinder";
import { CollectionGrid } from "@/components/CollectionGrid";
import { EditorialLookbook } from "@/components/EditorialLookbook";
import { ShoppableReels } from "@/components/ShoppableReels";
import { ReviewsMarquee } from "@/components/ReviewsMarquee";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";
import { STORE_CONFIG } from "@/config/storeConfig";
import { formatINR } from "@/lib/pricing";
import {
  resolveCampaignSlides,
  resolveEditorialDeckCards,
  resolveShoppableReels,
} from "@/lib/resolveMedia";

export default function HomePage() {
  const openingDeckCards = resolveEditorialDeckCards();
  const campaignSlides = resolveCampaignSlides();
  const reels = resolveShoppableReels(campaignSlides);

  return (
    <div className="min-h-screen bg-[#070708] text-[#F7F3EB]">
      <Navbar />

      <main>
        <EditorialOpeningHero cards={openingDeckCards} />
        <FragranceVaultHero />

        {/* Single-Row Centered Trust Bar (Desktop) / Clean Horizontal Scroll (Mobile) */}
        <div className="border-b border-[rgba(212,175,55,0.14)] bg-[#0E0D0C]/75 py-3.5">
          <div className="no-scrollbar mx-auto flex max-w-6xl items-center gap-5 overflow-x-auto whitespace-nowrap px-4 text-[10px] uppercase tracking-[0.22em] text-[#9E968A] md:justify-center md:overflow-visible md:text-[11px]">
            <span>{STORE_CONFIG.brand.concentration}</span>
            <span className="text-[#D4AF37]/45">•</span>
            <span>{STORE_CONFIG.brand.longevityHighlight}</span>
            <span className="text-[#D4AF37]/45">•</span>
            <span>
              Complimentary Pan-India Shipping Above{" "}
              {formatINR(STORE_CONFIG.shipping.freeAbove)}
            </span>
            <span className="text-[#D4AF37]/45">•</span>
            <span className="text-[#F3E2B3]">5% Extra Off on Prepaid UPI</span>
          </div>
        </div>

        <DiscoveryTray />
        <ScentFinder />
        <CollectionGrid />
        <EditorialLookbook slides={campaignSlides} />
        <ShoppableReels reels={reels} />
        <ReviewsMarquee />
        <FaqSection />
      </main>

      <Footer />
    </div>
  );
}
