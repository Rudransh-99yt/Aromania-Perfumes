"use client";

import React from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Gift } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function GiftNoteSelector() {
  const { giftNote, setGiftNote } = useStore();

  const toggleGiftNote = () => {
    setGiftNote({
      ...giftNote,
      enabled: !giftNote.enabled,
    });
  };

  return (
    <div className="rounded-2xl border border-[rgba(212,175,55,0.22)] bg-[#070708]/80">
      <button
        type="button"
        onClick={toggleGiftNote}
        aria-expanded={giftNote.enabled}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:text-[#F3E2B3]"
      >
        <div className="flex items-center gap-2.5">
          <Gift className="h-4 w-4 shrink-0 text-[#D4AF37]" />
          <div>
            <p className="text-xs font-medium text-[#F7F3EB]">
              Add a Complimentary Gift Note (Free)
            </p>
            <p className="text-[10px] text-[#9E968A]">
              Embossed obsidian & gold-foil presentation card
            </p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#D4AF37] transition-transform duration-200 ${
            giftNote.enabled ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {giftNote.enabled && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-[rgba(212,175,55,0.16)]"
          >
            <div className="space-y-3 p-4">
              <div>
                <label className="mb-1 block text-[10px] uppercase tracking-[0.16em] text-[#9E968A]">
                  Recipient Name
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={giftNote.recipientName}
                  onChange={(e) =>
                    setGiftNote({
                      ...giftNote,
                      recipientName: e.target.value,
                    })
                  }
                  placeholder="Dear Riya"
                  className="w-full rounded-lg border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#9E968A]/55 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[10px] uppercase tracking-[0.16em] text-[#9E968A]">
                    Personal Message
                  </label>
                  <span className="tabular-nums text-[10px] text-[#9E968A]">
                    {giftNote.message.length}/140
                  </span>
                </div>
                <textarea
                  rows={2}
                  maxLength={140}
                  value={giftNote.message}
                  onChange={(e) =>
                    setGiftNote({
                      ...giftNote,
                      message: e.target.value,
                    })
                  }
                  placeholder="For evenings that linger long after midnight."
                  className="w-full resize-none rounded-lg border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#9E968A]/55 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {/* Live Embossed Dark-Obsidian & Gold-Foil Card Preview */}
              <div
                aria-label="Live gold-foil gift card preview"
                className="relative overflow-hidden rounded-xl border border-[rgba(212,175,55,0.45)] bg-gradient-to-br from-[#19150F] via-[#0A0908] to-[#1F170B] p-4 shadow-[0_14px_34px_rgba(0,0,0,0.7)]"
              >
                <Image
                  src="/images/brand/logo-emblem.png"
                  alt=""
                  width={56}
                  height={56}
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="pointer-events-none absolute -bottom-1 right-2 h-14 w-14 object-contain opacity-[0.1]"
                />
                {/* Foil hairline inner border */}
                <div className="relative z-10 rounded-lg border border-[rgba(243,226,179,0.28)] px-3.5 py-3 text-center">
                  <div className="mb-2 flex justify-center">
                    <Image
                      src="/images/brand/logo-full.png"
                      alt="AROMANIA — Essence of Elegance"
                      width={124}
                      height={72}
                      loading="lazy"
                      decoding="async"
                      className="h-10 w-auto object-contain opacity-95"
                    />
                  </div>
                  <p className="mt-1 font-serif text-sm italic text-[#F3E2B3]">
                    {giftNote.recipientName.trim() || "For Someone Unforgettable"}
                  </p>
                  <p className="mt-1.5 min-h-[32px] font-serif text-base leading-snug text-[#F7F3EB]">
                    “
                    {giftNote.message.trim() ||
                      "May every spray become your signature memory."}
                    ”
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
