"use client";

import React, { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Instagram, MessageCircle, X } from "lucide-react";
import { STORE_CONFIG } from "@/config/storeConfig";
import { LEGAL_POLICIES, PolicyKey } from "@/config/legalPolicies";

const POLICY_LINKS: Array<{ key: PolicyKey; label: string }> = [
  { key: "privacy", label: "Privacy Policy" },
  { key: "terms", label: "Terms & Conditions" },
  { key: "refund", label: "Refund & Cancellation Policy" },
  { key: "shipping", label: "Shipping Policy" },
  { key: "contact", label: "Contact Us" },
];

export function Footer() {
  const [activePolicyKey, setActivePolicyKey] = useState<PolicyKey | null>(
    null
  );

  const activePolicy = activePolicyKey ? LEGAL_POLICIES[activePolicyKey] : null;

  return (
    <>
      <footer className="bg-[#070708] py-14 text-[#9E968A]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-8 border-b border-[rgba(212,175,55,0.16)] pb-10 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-4">
                <Image
                  src="/images/brand/logo-full.png"
                  alt="AROMANIA — Essence of Elegance"
                  width={220}
                  height={128}
                  loading="lazy"
                  decoding="async"
                  className="h-14 w-auto shrink-0 object-contain"
                />
              </div>
              <p className="mt-3.5 max-w-md text-xs leading-relaxed text-[#9E968A]">
                {STORE_CONFIG.brand.positioning} •{" "}
                {STORE_CONFIG.brand.concentration} • Dispatch in{" "}
                {STORE_CONFIG.shipping.dispatchWindow}.
              </p>
            </div>

            <div className="flex flex-col items-start gap-2.5 md:items-end">
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`https://wa.me/${STORE_CONFIG.brand.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[rgba(212,175,55,0.3)] bg-[#0E0D0C] px-4 py-2 text-xs text-[#F3E2B3] transition-colors hover:border-[#D4AF37]"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>WhatsApp: {STORE_CONFIG.brand.whatsappDisplay}</span>
                </a>
                <a
                  href={STORE_CONFIG.brand.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[rgba(212,175,55,0.24)] bg-[#0E0D0C] px-4 py-2 text-xs text-[#F3E2B3] transition-colors hover:border-[#D4AF37]"
                >
                  <Instagram className="h-3.5 w-3.5 text-[#D4AF37]" />
                  {STORE_CONFIG.brand.instagramHandle}
                </a>
              </div>
              <p className="text-[11px] text-[#9E968A]">
                Concierge: {STORE_CONFIG.brand.supportEmail}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <nav
              aria-label="Legal and compliance policies"
              className="flex flex-wrap gap-x-6 gap-y-2.5 text-xs"
            >
              {POLICY_LINKS.map((link) => (
                <button
                  key={link.key}
                  type="button"
                  onClick={() => setActivePolicyKey(link.key)}
                  className="text-left text-[#9E968A] transition-colors hover:text-[#F3E2B3]"
                >
                  {link.label}
                </button>
              ))}
            </nav>

            <p className="text-[11px] tracking-wide text-[#9E968A]/80">
              © 2026 {STORE_CONFIG.brand.name}. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      {/* Dark Compliance Policy Drawer Modal */}
      <AnimatePresence>
        {activePolicy && (
          <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActivePolicyKey(null)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.22 }}
              role="dialog"
              aria-modal="true"
              aria-label={activePolicy.title}
              className="relative z-10 flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[rgba(212,175,55,0.28)] bg-[#0E0D0C]/95 backdrop-blur-2xl sm:rounded-3xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[rgba(212,175,55,0.16)] px-6 py-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.26em] text-[#D4AF37]">
                    {STORE_CONFIG.brand.name} • Compliance & Concierge
                  </p>
                  <h2 className="mt-1 font-serif text-2xl text-[#F7F3EB]">
                    {activePolicy.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#9E968A]">
                    {activePolicy.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActivePolicyKey(null)}
                  aria-label="Close policy modal"
                  className="rounded-full border border-[rgba(212,175,55,0.22)] p-2 text-[#9E968A] transition-colors hover:border-[#D4AF37] hover:text-[#F7F3EB]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-5 overflow-y-auto px-6 py-5">
                {activePolicy.sections.map((section) => (
                  <div key={section.heading}>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F3E2B3]">
                      {section.heading}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9E968A] sm:text-sm">
                      {section.body}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
