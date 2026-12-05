"use client";

import React, { useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";

export type CardTier = "credit" | "debit";

export type CardNetwork = "VISA" | "MASTERCARD" | "RUPAY" | "CARD";

export function detectCardNetwork(rawDigits: string): CardNetwork {
  const digits = rawDigits.replace(/\D/g, "");
  if (!digits) return "CARD";
  if (digits.startsWith("4")) return "VISA";

  const two = Number(digits.slice(0, 2));
  const four = Number(digits.slice(0, 4));
  if (
    (two >= 51 && two <= 55) ||
    (digits.length >= 4 && four >= 2221 && four <= 2720)
  ) {
    return "MASTERCARD";
  }

  if (
    digits.startsWith("60") ||
    digits.startsWith("65") ||
    digits.startsWith("81") ||
    digits.startsWith("82") ||
    digits.startsWith("508")
  ) {
    return "RUPAY";
  }

  return "CARD";
}

export function formatCardNumberDisplay(rawDigits: string): string {
  const clean = rawDigits.replace(/\D/g, "").slice(0, 16);
  const padded = clean.padEnd(16, "•");
  return `${padded.slice(0, 4)}  ${padded.slice(4, 8)}  ${padded.slice(
    8,
    12
  )}  ${padded.slice(12, 16)}`;
}

interface InteractiveCard3DProps {
  tier: CardTier;
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvv: string;
  isFlipped: boolean;
  onToggleFlip: () => void;
}

export function InteractiveCard3D({
  tier,
  cardNumber,
  cardHolder,
  expiry,
  cvv,
  isFlipped,
  onToggleFlip,
}: InteractiveCard3DProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const network = detectCardNetwork(cardNumber);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isFlipped) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 12).toFixed(2)),
      ry: Number((px * 14).toFixed(2)),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const isCredit = tier === "credit";

  return (
    <div className="flex flex-col items-center">
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        onClick={onToggleFlip}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggleFlip();
          }
        }}
        aria-label="Interactive 3D payment card preview. Click to flip front or CVV side."
        className="perspective-1200 w-full max-w-[332px] cursor-pointer select-none focus:outline-none"
      >
        <div
          style={{
            transform: isFlipped
              ? "rotateY(180deg)"
              : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: "transform 620ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="preserve-3d relative aspect-[1.586/1] w-full will-change-transform"
        >
          {/* FRONT FACE */}
          <div
            className="backface-hidden absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border p-5 shadow-[0_24px_55px_rgba(0,0,0,0.85)]"
            style={{
              borderColor: isCredit
                ? "rgba(212, 175, 55, 0.45)"
                : "rgba(243, 226, 179, 0.36)",
              background: isCredit
                ? "linear-gradient(135deg, #1A1815 0%, #09090A 48%, #261E11 100%)"
                : "linear-gradient(135deg, #2D2212 0%, #110E0A 52%, #473419 100%)",
            }}
          >
            {/* Guilloche Metallic Sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                backgroundImage: isCredit
                  ? "radial-gradient(circle at 18% 12%, rgba(243,226,179,0.28) 0%, transparent 55%), repeating-linear-gradient(45deg, rgba(212,175,55,0.08) 0px, transparent 1px, transparent 14px)"
                  : "radial-gradient(circle at 82% 20%, rgba(243,226,179,0.32) 0%, transparent 52%), repeating-linear-gradient(-45deg, rgba(243,226,179,0.08) 0px, transparent 1px, transparent 12px)",
              }}
            />

            {/* Top Row: Tier Badge + Card Network Emblem */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {/* Metallic EMV Chip */}
                <span className="flex h-7 w-9 items-center justify-center rounded-[5px] border border-[#F3E2B3]/45 bg-gradient-to-br from-[#F3E2B3] via-[#D4AF37] to-[#8B671B]">
                  <span className="h-4 w-5 rounded-[2px] border border-[#070708]/35" />
                </span>
                <span className="rounded-full border border-[rgba(212,175,55,0.35)] bg-[#070708]/60 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-[#F3E2B3]">
                  {isCredit ? "PLATINUM CREDIT" : "SIGNATURE DEBIT"}
                </span>
              </div>

              <div className="flex h-7 items-center">
                {network === "VISA" && (
                  <span className="font-serif text-lg font-semibold italic tracking-[0.12em] text-[#F3E2B3]">
                    VISA
                  </span>
                )}
                {network === "MASTERCARD" && (
                  <span className="flex items-center">
                    <span className="h-5 w-5 rounded-full bg-[#B5542B]/90" />
                    <span className="-ml-2 h-5 w-5 rounded-full bg-[#D4AF37]/90" />
                  </span>
                )}
                {network === "RUPAY" && (
                  <span className="text-xs font-semibold tracking-[0.16em] text-[#F3E2B3]">
                    RuPay
                  </span>
                )}
                {network === "CARD" && (
                  <span className="text-[10px] uppercase tracking-[0.22em] text-[#9E968A]">
                    AROMANIA
                  </span>
                )}
              </div>
            </div>

            {/* Middle Row: Live Formatted Card Number */}
            <div className="relative z-10 pt-2">
              <p className="tabular-nums font-mono text-base tracking-[0.16em] text-[#F7F3EB] sm:text-lg">
                {formatCardNumberDisplay(cardNumber)}
              </p>
            </div>

            {/* Bottom Row: Cardholder & Expiry */}
            <div className="relative z-10 flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[8px] uppercase tracking-[0.24em] text-[#9E968A]">
                  Cardholder
                </p>
                <p className="mt-0.5 truncate text-xs font-medium uppercase tracking-[0.16em] text-[#F7F3EB]">
                  {cardHolder.trim() || "AROMANIA PATRON"}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[8px] uppercase tracking-[0.24em] text-[#9E968A]">
                  Valid Thru
                </p>
                <p className="tabular-nums mt-0.5 font-mono text-xs tracking-[0.14em] text-[#F3E2B3]">
                  {expiry.trim() || "MM/YY"}
                </p>
              </div>
            </div>
          </div>

          {/* BACK FACE (180deg CVV Side) */}
          <div
            className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-[rgba(212,175,55,0.42)] bg-gradient-to-br from-[#161411] via-[#080809] to-[#231B0E] py-5 shadow-[0_24px_55px_rgba(0,0,0,0.85)]"
          >
            {/* Magnetic Stripe */}
            <div className="h-9 w-full bg-[#020202] border-y border-[rgba(212,175,55,0.2)]" />

            {/* Signature Strip & Live CVV */}
            <div className="px-5">
              <p className="text-[8px] uppercase tracking-[0.24em] text-[#9E968A]">
                Authorized Signature • CVV
              </p>
              <div className="mt-1.5 flex items-center justify-between rounded-md bg-[#E8E1D3] px-3 py-2 text-[#070708]">
                <span className="h-3 w-36 rounded-sm bg-[repeating-linear-gradient(135deg,#C9BEAA_0px,#C9BEAA_4px,#E8E1D3_4px,#E8E1D3_8px)]" />
                <span className="tabular-nums font-mono text-sm font-semibold tracking-[0.2em]">
                  {(cvv.replace(/\D/g, "") || "•••").padEnd(3, "•")}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between px-5 text-[9px] uppercase tracking-[0.2em] text-[#9E968A]">
              <span>AROMANIA VAULT PAY</span>
              <span>{network}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Security Badges Directly Below Card */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[10px] uppercase tracking-[0.18em] text-[#9E968A]">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3 w-3 text-[#D4AF37]" />
          256-Bit SSL Encrypted
        </span>
        <span className="text-[#D4AF37]/40">•</span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3 w-3 text-[#D4AF37]" />
          PCI-DSS Compliant
        </span>
      </div>
    </div>
  );
}
