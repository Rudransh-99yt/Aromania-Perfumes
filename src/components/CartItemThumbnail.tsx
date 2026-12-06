"use client";

import React from "react";
import Image from "next/image";
import { FRAGRANCE_MAP } from "@/config/storeConfig";
import { CartItem } from "@/lib/pricing";
import { TesterVial10ml } from "@/components/TesterVial10ml";

interface CartItemThumbnailProps {
  item: CartItem;
}

export function CartItemThumbnail({ item }: CartItemThumbnailProps) {
  if (item.kind === "duo") {
    const vials = item.duoSelection
      .map((id) => FRAGRANCE_MAP[id])
      .filter(Boolean);

    if (vials.length >= 6) {
      return (
        <div
          aria-label="All 6 Vault 10ml Discovery Box vials"
          className="relative flex h-[56px] w-[48px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[rgba(212,175,55,0.34)] bg-[#070708]"
        >
          <div className="grid scale-[0.42] grid-cols-3 gap-x-0.5 gap-y-0.5">
            {vials.slice(0, 6).map((scent, idx) => (
              <TesterVial10ml key={`${scent.id}-${idx}`} fragrance={scent} size="sm" />
            ))}
          </div>
        </div>
      );
    }

    if (vials.length === 3) {
      return (
        <div
          aria-label={`${vials.map((v) => v.name).join(", ")} 10ml tester vials`}
          className="relative flex h-[56px] w-[48px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[rgba(212,175,55,0.32)] bg-[#070708] px-0.5"
        >
          <div className="flex scale-[0.58] items-center -space-x-3">
            {vials.map((scent, idx) => (
              <TesterVial10ml key={`${scent.id}-${idx}`} fragrance={scent} size="sm" />
            ))}
          </div>
        </div>
      );
    }

    return (
      <div
        aria-label={`${vials.map((v) => v.name).join(" and ")} 10ml tester vials`}
        className="relative flex h-[56px] w-[48px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[rgba(212,175,55,0.3)] bg-[#070708] px-0.5"
      >
        <div className="flex scale-[0.72] items-center -space-x-2">
          {vials.slice(0, 2).map((scent, idx) => (
            <TesterVial10ml key={`${scent.id}-${idx}`} fragrance={scent} size="sm" />
          ))}
        </div>
      </div>
    );
  }

  const scent = FRAGRANCE_MAP[item.id];

  if (item.size === "10ml") {
    return (
      <div
        aria-label={`${scent.name} 10ml vial`}
        className="relative flex h-[56px] w-[48px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[rgba(212,175,55,0.28)] bg-[#070708]"
      >
        <div className="scale-[0.76]">
          <TesterVial10ml fragrance={scent} size="sm" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-[56px] w-[48px] shrink-0 overflow-hidden rounded-lg border border-[rgba(212,175,55,0.32)] bg-[#070708]">
      <Image
        src={scent.heroImage}
        alt={`${scent.name} 50ml Extrait de Parfum`}
        fill
        loading="lazy"
        decoding="async"
        sizes="48px"
        className="scale-[1.11] object-cover object-center"
      />
    </div>
  );
}
