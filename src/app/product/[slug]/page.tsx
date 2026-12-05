import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  FRAGRANCES,
  FRAGRANCE_MAP,
  FragranceId,
  STORE_CONFIG,
} from "@/config/storeConfig";
import { isValidFragranceId } from "@/lib/pricing";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export function generateStaticParams() {
  return FRAGRANCES.map((f) => ({ slug: f.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidFragranceId(slug)) {
    return { title: `Fragrance Not Found | ${STORE_CONFIG.brand.name}` };
  }
  const fragrance = FRAGRANCE_MAP[slug as FragranceId];
  return {
    title: `${fragrance.name} — ${fragrance.concentration} | ${STORE_CONFIG.brand.name}`,
    description: fragrance.story,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isValidFragranceId(slug)) {
    notFound();
  }

  const fragrance = FRAGRANCE_MAP[slug];

  return (
    <div className="min-h-screen bg-[#070708] text-[#F7F3EB]">
      <Navbar backHref="/#collection" backLabel="Back to Collection" />
      <main>
        <ProductDetailClient fragrance={fragrance} />
      </main>
      <Footer />
    </div>
  );
}
