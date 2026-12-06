"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Play, ShoppingBag, Volume2, VolumeX } from "lucide-react";
import { FRAGRANCE_MAP, STORE_CONFIG } from "@/config/storeConfig";
import { useStore } from "@/context/StoreContext";
import { formatINR, getPriceAnchor } from "@/lib/pricing";
import type { ResolvedShoppableReel } from "@/lib/resolveMedia";

function ReelCard({ reel }: { reel: ResolvedShoppableReel }) {
  const { addToBagWithFlight } = useStore();
  const [muted, setMuted] = useState(true);
  const reelCardRef = useRef<HTMLElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const fragrance = FRAGRANCE_MAP[reel.fragranceId];
  const priceAnchor = getPriceAnchor(reel.size);
  const price = priceAnchor.price;

  const toggleAudio = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  return (
    <article
      ref={reelCardRef}
      className="group relative aspect-[9/16] w-[254px] shrink-0 snap-start overflow-hidden rounded-3xl border border-[rgba(212,175,55,0.22)] bg-[#0E0D0C] sm:w-[272px]"
    >
      {reel.videoSrc ? (
        <video
          ref={videoRef}
          src={reel.videoSrc}
          poster={reel.posterImage}
          autoPlay
          loop
          muted={muted}
          playsInline
          preload="none"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="relative h-full w-full overflow-hidden">
          <Image
            src={reel.posterImage}
            alt={reel.title}
            fill
            loading="lazy"
            decoding="async"
            sizes="258px"
            className="scale-[1.11] object-cover transition-transform duration-700 group-hover:scale-[1.15]"
          />
        </div>
      )}

      {/* Atmospheric Dark Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070708] via-[#070708]/25 to-[#070708]/45"
      />

      {/* Top Overlay: Duration & Mute/Unmute Toggle (only when video is present) */}
      <div className="absolute inset-x-3.5 top-3.5 z-10 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(212,175,55,0.28)] bg-[#070708]/75 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-[#F3E2B3] backdrop-blur-md">
          <Play className="h-2.5 w-2.5 fill-[#D4AF37] text-[#D4AF37]" />
          {reel.duration}
        </span>

        {reel.videoSrc && (
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={muted ? "Unmute reel audio" : "Mute reel audio"}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(212,175,55,0.28)] bg-[#070708]/75 text-[#F7F3EB] backdrop-blur-md transition-colors hover:border-[#D4AF37]"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#9E968A]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#F3E2B3]" />
            )}
          </button>
        )}
      </div>

      {/* Caption + Bottom Frosted Obsidian Product Pill */}
      <div className="absolute inset-x-2.5 bottom-3 z-10 space-y-2.5">
        <div className="px-1">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#D4AF37]">
            {reel.handle}
          </p>
          <p className="mt-0.5 text-xs font-medium leading-snug text-[#F7F3EB]">
            {reel.caption}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[rgba(212,175,55,0.3)] bg-[#0E0D0C]/90 p-2.5 backdrop-blur-xl">
          <Link
            href={`/product/${fragrance.id}`}
            className="min-w-0 flex-1 text-left focus:outline-none"
          >
            <p className="truncate font-serif text-[15px] leading-tight text-[#F7F3EB] transition-colors hover:text-[#F3E2B3] sm:text-base">
              {fragrance.name}
            </p>
            <p className="tabular-nums mt-0.5 flex items-baseline gap-1.5 whitespace-nowrap text-[10.5px] text-[#9E968A]">
              <span>{reel.size}</span>
              <span className="line-through">{formatINR(priceAnchor.mrp)}</span>
              <span className="font-semibold text-[#F3E2B3]">
                {formatINR(price)}
              </span>
            </p>
          </Link>

          <button
            ref={btnRef}
            type="button"
            onClick={() =>
              addToBagWithFlight({
                item: {
                  kind: "single",
                  id: fragrance.id,
                  size: reel.size,
                },
                scentLabel: fragrance.name,
                sizeLabel: reel.size,
                imageSrc:
                  reel.size === "10ml"
                    ? STORE_CONFIG.assets.testersBanner
                    : fragrance.heroImage,
                accentColor: fragrance.liquidTopColor,
                sourceEl: reelCardRef.current ?? btnRef.current,
              })
            }
            className="gold-button inline-flex min-h-[38px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em]"
          >
            <ShoppingBag className="h-2.5 w-2.5 shrink-0" />
            <span>ADD TO BAG</span>
          </button>
        </div>
      </div>
    </article>
  );
}

interface ShoppableReelsProps {
  reels: ResolvedShoppableReel[];
}

export function ShoppableReels({ reels }: ShoppableReelsProps) {
  return (
    <section
      id="worn-and-loved"
      className="scroll-mt-24 border-b border-[rgba(212,175,55,0.16)] bg-[#070708] py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.32em] text-[#D4AF37]">
            Community Rituals
          </p>
          <h2 className="mt-2 font-serif text-3xl font-normal text-[#F7F3EB] sm:text-5xl">
            Worn &amp;{" "}
            <span className="italic text-[#F3E2B3]">Loved</span>
          </h2>
        </div>

        <div className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
          {reels.map((reel) => (
            <ReelCard key={reel.id} reel={reel} />
          ))}
        </div>
      </div>
    </section>
  );
}
