"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";
import {
  BottleSize,
  FRAGRANCES,
  FragranceSKU,
  STORE_CONFIG,
} from "@/config/storeConfig";
import { useStore } from "@/context/StoreContext";
import { formatINR, getPriceAnchor } from "@/lib/pricing";

function CollectionCard({ fragrance }: { fragrance: FragranceSKU }) {
  const { addToBagWithFlight } = useStore();
  const [size, setSize] = useState<BottleSize>("50ml");
  const cardMediaRef = useRef<HTMLAnchorElement | null>(null);
  const addBtnRef = useRef<HTMLButtonElement | null>(null);
  const priceAnchor = getPriceAnchor(size);

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-[rgba(212,175,55,0.18)] bg-[#0E0D0C]/90 transition-all duration-300 hover:-translate-y-1 hover:border-[rgba(212,175,55,0.45)]">
      {/* Pure 4:5 Studio Image Canvas — hover cross-fades to Notes infographic, click opens /product/[slug] */}
      <Link
        ref={cardMediaRef}
        href={`/product/${fragrance.id}`}
        aria-label={`Inspect ${fragrance.name} Extrait de Parfum`}
        className="relative block aspect-[4/5] w-full overflow-hidden border-b border-[rgba(212,175,55,0.14)] bg-[#070708]"
      >
        <Image
          src={fragrance.heroImage}
          alt={`${fragrance.name} Extrait de Parfum bottle`}
          fill
          loading="lazy"
          decoding="async"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="scale-[1.11] object-cover opacity-100 transition-opacity duration-500 md:group-hover:opacity-0"
        />

        <Image
          src={fragrance.notesImage}
          alt={`${fragrance.name} olfactory notes breakdown`}
          fill
          loading="lazy"
          decoding="async"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="scale-[1.11] object-cover opacity-0 transition-opacity duration-500 md:group-hover:opacity-100"
        />

        <span className="tabular-nums pointer-events-none absolute left-3.5 top-3.5 z-10 rounded-full bg-[#D4AF37] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#070708] shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
          {priceAnchor.discountBadge}
        </span>
      </Link>

      {/* Decluttered 3-Line Card Body */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <Link
              href={`/product/${fragrance.id}`}
              className="font-serif text-2xl text-[#F7F3EB] transition-colors hover:text-[#F3E2B3]"
            >
              {fragrance.name}
            </Link>
            <div className="tabular-nums flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-xs text-[#9E968A] line-through">
                {formatINR(priceAnchor.mrp)}
              </span>
              <span className="font-serif text-xl font-medium text-[#F7F3EB]">
                {formatINR(priceAnchor.price)}
              </span>
              <span className="text-xs font-medium text-emerald-400/90">
                {priceAnchor.discountText}
              </span>
            </div>
          </div>
          <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-[#D4AF37]">
            {fragrance.shortVibe}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2.5 border-t border-[rgba(212,175,55,0.12)] pt-4">
          <div className="inline-flex rounded-full border border-[rgba(212,175,55,0.22)] bg-[#070708] p-0.5">
            {(["50ml", "10ml"] as BottleSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSize(sz)}
                className={`tabular-nums rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  size === sz
                    ? "bg-[#D4AF37] text-[#070708]"
                    : "text-[#9E968A] hover:text-[#F7F3EB]"
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          <button
            ref={addBtnRef}
            type="button"
            onClick={() =>
              addToBagWithFlight({
                item: {
                  kind: "single",
                  id: fragrance.id,
                  size,
                },
                scentLabel: fragrance.name,
                sizeLabel: size,
                imageSrc:
                  size === "10ml"
                    ? STORE_CONFIG.assets.testersBanner
                    : fragrance.heroImage,
                accentColor: fragrance.liquidTopColor,
                sourceEl: cardMediaRef.current ?? addBtnRef.current,
              })
            }
            className="gold-button inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em]"
          >
            <ShoppingBag className="h-3 w-3" />
            ADD TO BAG
          </button>
        </div>
      </div>
    </article>
  );
}

export function CollectionGrid() {
  return (
    <section
      id="collection"
      className="scroll-mt-24 border-b border-[rgba(212,175,55,0.16)] bg-[#070708] py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.32em] text-[#D4AF37]">
            Signature Extrait Lineup
          </p>
          <h2 className="mt-2 font-serif text-3xl font-normal text-[#F7F3EB] sm:text-5xl">
            The Complete{" "}
            <span className="italic text-[#F3E2B3]">Collection</span>
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FRAGRANCES.map((fragrance) => (
            <CollectionCard key={fragrance.id} fragrance={fragrance} />
          ))}
        </div>
      </div>
    </section>
  );
}
