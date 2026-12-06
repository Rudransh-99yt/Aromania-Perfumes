"use client";

import React, { useMemo, useState } from "react";
import { FragranceSKU } from "@/config/storeConfig";

interface ScentEvolutionScrubberProps {
  fragrance: FragranceSKU;
}

const TIMELINE_STOPS = [
  { hour: 0, label: "0h Spray" },
  { hour: 2, label: "2h Peak" },
  { hour: 6, label: "6h Heart" },
  { hour: 12, label: "12h Dry-Down" },
];

// Aromania 25% Extrait curve remains rich up to 12h; standard 10% EDT/EDP drops sharply by hour 3-4
function extraitIntensityAtHour(hour: number): number {
  if (hour <= 1) return 92 + hour * 6; // 92 -> 98
  if (hour <= 2.5) return 98;
  if (hour <= 6) return 98 - ((hour - 2.5) / 3.5) * 16; // 98 -> 82
  return Math.max(58, 82 - ((hour - 6) / 6) * 24); // 82 -> 58
}

function standardPerfumeIntensityAtHour(hour: number): number {
  if (hour <= 0.5) return 86;
  if (hour <= 3.5) return Math.max(18, 86 - ((hour - 0.5) / 3) * 68); // 86 -> 18
  return Math.max(4, 18 - ((hour - 3.5) / 8.5) * 14); // 18 -> 4
}

export function ScentEvolutionScrubber({
  fragrance,
}: ScentEvolutionScrubberProps) {
  const [hour, setHour] = useState<number>(2);

  const stage = useMemo(() => {
    if (hour < 2) {
      return {
        tier: "top" as const,
        heading: "Opening Projection",
        description:
          "Crisp citrus and aromatic top notes bloom off pulse points immediately on spray.",
      };
    }
    if (hour < 6) {
      return {
        tier: "heart" as const,
        heading: "Peak Sillage & Heart",
        description:
          "The 25% Extrait oil core anchors radiant floral and spiced mid-accords across warm Indian air.",
      };
    }
    return {
      tier: "base" as const,
      heading: "12-Hour Dry-Down",
      description:
        "Resinous amber, aged woods, and skin musk linger cleanly well past sunset.",
    };
  }, [hour]);

  const { extraitPath, standardPath, activeX, activeExtraitY, activeStdY } =
    useMemo(() => {
      const width = 320;
      const height = 104;
      const padX = 14;
      const padTop = 12;
      const padBottom = 14;
      const plotW = width - padX * 2;
      const plotH = height - padTop - padBottom;

      const toPoint = (h: number, pct: number) => {
        const x = padX + (h / 12) * plotW;
        const y = padTop + (1 - pct / 100) * plotH;
        return { x, y };
      };

      const steps = 24;
      const exPts: string[] = [];
      const stPts: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const h = (i / steps) * 12;
        const ep = toPoint(h, extraitIntensityAtHour(h));
        const sp = toPoint(h, standardPerfumeIntensityAtHour(h));
        exPts.push(`${i === 0 ? "M" : "L"} ${ep.x.toFixed(1)} ${ep.y.toFixed(1)}`);
        stPts.push(`${i === 0 ? "M" : "L"} ${sp.x.toFixed(1)} ${sp.y.toFixed(1)}`);
      }

      const curEx = toPoint(hour, extraitIntensityAtHour(hour));
      const curSt = toPoint(hour, standardPerfumeIntensityAtHour(hour));

      return {
        extraitPath: exPts.join(" "),
        standardPath: stPts.join(" "),
        activeX: curEx.x,
        activeExtraitY: curEx.y,
        activeStdY: curSt.y,
      };
    }, [hour]);

  const extraitPct = Math.round(extraitIntensityAtHour(hour));
  const stdPct = Math.round(standardPerfumeIntensityAtHour(hour));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
            12-Hour Scent Evolution
          </p>
          <h3 className="mt-0.5 font-serif text-xl text-[#F7F3EB]">
            {stage.heading}
          </h3>
        </div>
        <span className="tabular-nums rounded-full border border-[rgba(212,175,55,0.34)] bg-[#141210] px-3 py-1 text-xs font-medium text-[#F3E2B3]">
          Hour {hour === 0 ? "0.0" : hour.toFixed(1)} / 12h
        </span>
      </div>

      <p className="text-[14.5px] leading-[1.68] text-[#DDD6C8]">
        {stage.description}
      </p>

      {/* Dual Intensity Curve SVG */}
      <div className="rounded-2xl border border-white/10 bg-[#0B0B0D] p-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.15em]">
          <span className="tabular-nums inline-flex items-center gap-1.5 text-[#F7F3EB]">
            <span className="h-2 w-2 rounded-full bg-[#D4AF37]" />
            Aromania 25% Extrait ({extraitPct}%)
          </span>
          <span className="tabular-nums inline-flex items-center gap-1.5 text-[#A8A095]">
            <span className="h-2 w-2 rounded-full bg-[#686158]" />
            Standard 10% Perfume ({stdPct}%)
          </span>
        </div>

        <svg
          viewBox="0 0 320 104"
          className="h-24 w-full overflow-visible"
          aria-label="Aromania 25% Extrait vs Standard 10% Perfume 12-hour longevity curve"
        >
          {/* Baseline grid */}
          <line
            x1="14"
            y1="90"
            x2="306"
            y2="90"
            stroke="rgba(212,175,55,0.16)"
            strokeWidth="1"
          />
          <line
            x1="14"
            y1="51"
            x2="306"
            y2="51"
            stroke="rgba(212,175,55,0.09)"
            strokeDasharray="3 4"
            strokeWidth="1"
          />

          {/* Standard 10% curve */}
          <path
            d={standardPath}
            fill="none"
            stroke="#686158"
            strokeWidth="1.75"
            strokeDasharray="4 4"
          />

          {/* Aromania 25% Extrait curve */}
          <path
            d={extraitPath}
            fill="none"
            stroke="#D4AF37"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Active time vertical guide */}
          <line
            x1={activeX}
            y1="8"
            x2={activeX}
            y2="90"
            stroke="rgba(243,226,179,0.35)"
            strokeWidth="1"
          />

          {/* Live markers */}
          <circle cx={activeX} cy={activeStdY} r="3.5" fill="#686158" />
          <circle
            cx={activeX}
            cy={activeExtraitY}
            r="5"
            fill="#F3E2B3"
            stroke="#070708"
            strokeWidth="1.5"
          />
        </svg>

        {/* Interactive Scrubber Range Slider */}
        <div className="mt-2.5">
          <input
            type="range"
            min={0}
            max={12}
            step={0.5}
            value={hour}
            onChange={(e) => setHour(Number(e.target.value))}
            aria-label="Scrub fragrance evolution from 0 to 12 hours"
            className="gold-scrubber w-full"
          />
          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-medium">
            {TIMELINE_STOPS.map((stop) => {
              const isNear = Math.abs(hour - stop.hour) <= 1.25;
              return (
                <button
                  key={stop.hour}
                  type="button"
                  onClick={() => setHour(stop.hour)}
                  className={`whitespace-nowrap py-1 transition-colors hover:text-[#F7F3EB] ${
                    isNear ? "text-[#E6DFD3]" : "text-[#A8A095]"
                  }`}
                >
                  {stop.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Clickable Note Illumination Cards (Jump Slider to Phase) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {(
          [
            {
              key: "top" as const,
              targetHour: 1,
              title: "TOP 0–2H",
              notes: fragrance.notes.top,
            },
            {
              key: "heart" as const,
              targetHour: 3,
              title: "HEART 2–6H",
              notes: fragrance.notes.heart,
            },
            {
              key: "base" as const,
              targetHour: 9,
              title: "BASE 6–12H",
              notes: fragrance.notes.base,
            },
          ] as const
        ).map((tier) => {
          const active = stage.tier === tier.key;
          return (
            <button
              key={tier.key}
              type="button"
              onClick={() => setHour(tier.targetHour)}
              className={`rounded-2xl border px-3.5 py-3 text-left transition-all duration-300 ${
                active
                  ? "border-[rgba(212,175,55,0.68)] bg-[#19150E] shadow-[0_0_24px_rgba(212,175,55,0.16)]"
                  : "border-white/10 bg-[#101013] hover:border-[rgba(212,175,55,0.38)]"
              }`}
            >
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#E5C468]">
                {tier.title}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#F7F3EB]">
                {tier.notes.join(", ")}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
