"use client";

import React from "react";
import { FragranceSKU } from "@/config/storeConfig";

interface TesterVial10mlProps {
  fragrance: FragranceSKU;
  size?: "sm" | "md";
}

export function TesterVial10ml({
  fragrance,
  size = "md",
}: TesterVial10mlProps) {
  const isSm = size === "sm";

  return (
    <div
      className={`relative flex select-none flex-col items-center ${
        isSm ? "w-7" : "w-9"
      }`}
      aria-hidden="true"
    >
      {/* Clear Frosted Translucent Spray Cap */}
      <div
        className={`relative rounded-t-[4px] border border-white/25 bg-gradient-to-r from-white/25 via-white/10 to-white/20 backdrop-blur-[2px] ${
          isSm ? "h-4 w-4" : "h-5 w-5"
        }`}
      >
        {/* Inner translucent nozzle stem visible inside cap */}
        <span
          className={`mx-auto mt-1 block rounded-[2px] bg-white/45 ${
            isSm ? "h-2 w-1.5" : "h-2.5 w-2"
          }`}
        />
      </div>

      {/* Frosted Ribbed Atomizer Collar */}
      <div
        className={`rounded-t-[2px] border-x border-t border-white/30 bg-gradient-to-r from-[#D9D5CE]/80 via-[#F4F1EA]/90 to-[#C8C2B8]/80 ${
          isSm ? "h-2 w-[18px]" : "h-2.5 w-[22px]"
        }`}
      />

      {/* Cylindrical Glass Body + Vertical Wrap Pastel Label */}
      <div
        className={`relative overflow-hidden rounded-b-[6px] border border-white/35 bg-gradient-to-r from-white/20 via-transparent to-white/25 shadow-[0_10px_24px_rgba(0,0,0,0.65)] ${
          isSm ? "h-12 w-[18px]" : "h-16 w-[22px]"
        }`}
      >
        {/* Inner Liquid & Dip Tube */}
        <div
          className="absolute inset-x-[1px] top-[3px] bottom-[3px] rounded-b-[4px] opacity-35"
          style={{
            background: `linear-gradient(180deg, ${fragrance.liquidTopColor} 0%, ${fragrance.liquidBottomColor} 100%)`,
          }}
        />
        <span className="absolute left-1/2 top-0 h-full w-[1px] -translate-x-1/2 bg-white/45" />

        {/* Vertical Wrapped Pastel Label Matching Aromania Real 10ml Testers */}
        <div
          style={{ backgroundColor: fragrance.testerLabelColor }}
          className="relative z-10 mx-[1px] mt-1 flex h-[84%] items-center justify-center rounded-[2px] border-y border-black/15 shadow-inner"
        >
          <span
            style={{ writingMode: "vertical-rl" }}
            className={`rotate-180 font-sans font-semibold uppercase tracking-[0.12em] text-[#141210] ${
              isSm ? "text-[4.5px]" : "text-[5.5px]"
            }`}
          >
            {fragrance.name}
          </span>
        </div>

        {/* Thick Cylindrical Glass Base */}
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/35" />
      </div>
    </div>
  );
}
