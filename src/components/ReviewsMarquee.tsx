import React from "react";
import { ShieldCheck, Star } from "lucide-react";
import { CUSTOMER_REVIEWS, STORE_CONFIG } from "@/config/storeConfig";

export function ReviewsMarquee() {
  return (
    <section
      id="reviews"
      aria-label="Customer Reviews"
      className="scroll-mt-24 overflow-hidden border-b border-[rgba(212,175,55,0.16)] bg-[#0E0D0C]/50 py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.32em] text-[#D4AF37]">
            Pan-India Impressions
          </p>
          <h2 className="mt-2 font-serif text-3xl font-normal text-[#F7F3EB] sm:text-4xl">
            Spoken on{" "}
            <span className="italic text-[#F3E2B3]">Skin</span>
          </h2>
        </div>
      </div>

      {/* Infinite Pause-on-Hover Marquee */}
      <div className="marquee-wrapper relative mt-8 overflow-hidden">
        <div className="flex w-max animate-aromania-marquee gap-4 px-4">
          {CUSTOMER_REVIEWS.map((review) => (
            <article
              key={review.id}
              className="w-[290px] shrink-0 rounded-2xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/90 p-5 sm:w-[320px]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-0.5 text-[#D4AF37]">
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3 w-3 fill-[#D4AF37] text-[#D4AF37]"
                    />
                  ))}
                </div>
                <span className="text-[10px] uppercase tracking-[0.16em] text-[#9E968A]">
                  {review.scent}
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#F7F3EB] sm:text-sm">
                “{review.quote}”
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-[rgba(212,175,55,0.12)] pt-3 text-[11px]">
                <span className="font-medium text-[#F3E2B3]">
                  {review.author}, {review.city}
                </span>
                <span className="text-[10px] text-[#9E968A]">
                  {review.verifiedSource}
                </span>
              </div>
            </article>
          ))}

          {/* Duplicate strip for continuous horizontal scroll */}
          {CUSTOMER_REVIEWS.map((review) => (
            <article
              key={`${review.id}-dup`}
              aria-hidden="true"
              className="w-[290px] shrink-0 rounded-2xl border border-[rgba(212,175,55,0.2)] bg-[#070708]/90 p-5 sm:w-[320px]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-0.5 text-[#D4AF37]">
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3 w-3 fill-[#D4AF37] text-[#D4AF37]"
                    />
                  ))}
                </div>
                <span className="text-[10px] uppercase tracking-[0.16em] text-[#9E968A]">
                  {review.scent}
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#F7F3EB] sm:text-sm">
                “{review.quote}”
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-[rgba(212,175,55,0.12)] pt-3 text-[11px]">
                <span className="font-medium text-[#F3E2B3]">
                  {review.author}, {review.city}
                </span>
                <span className="text-[10px] text-[#9E968A]">
                  {review.verifiedSource}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Subtle Amazon.in Marketplace Trust Bar */}
      <div className="mx-auto mt-8 flex max-w-6xl justify-center px-4 sm:px-6">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-[rgba(212,175,55,0.24)] bg-[#070708]/90 px-5 py-2 text-[11px] uppercase tracking-[0.22em] text-[#9E968A]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
          <span>{STORE_CONFIG.brand.amazonStoreNote}</span>
          <span className="text-[#D4AF37]/40">•</span>
          <span className="text-[#F3E2B3]">Pan-India Trusted Extrait</span>
        </div>
      </div>
    </section>
  );
}
