"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ChevronDown, Star } from "lucide-react";
import {
  CustomerReview,
  FragranceId,
  FragranceSKU,
  SCENT_REVIEWS,
  STORE_CONFIG,
} from "@/config/storeConfig";
import { sanitizePlainText } from "@/lib/pricing";

const reviewListeners = new Set<() => void>();
let reviewCacheRaw: string | null = null;
let reviewCacheParsed: Partial<Record<FragranceId, CustomerReview[]>> = {};

function subscribeReviews(cb: () => void): () => void {
  reviewListeners.add(cb);
  const onStorage = () => cb();
  window.addEventListener("storage", onStorage);
  return () => {
    reviewListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

const EMPTY_CUSTOM_REVIEWS: Partial<Record<FragranceId, CustomerReview[]>> = {};

function readStoredReviews(): Partial<Record<FragranceId, CustomerReview[]>> {
  if (typeof window === "undefined") return EMPTY_CUSTOM_REVIEWS;
  try {
    const raw = window.localStorage.getItem(
      STORE_CONFIG.storageKeys.customReviews
    );
    if (raw === reviewCacheRaw) return reviewCacheParsed;
    reviewCacheRaw = raw;
    if (!raw) {
      reviewCacheParsed = EMPTY_CUSTOM_REVIEWS;
      return reviewCacheParsed;
    }
    const parsed = JSON.parse(raw);
    reviewCacheParsed =
      parsed && typeof parsed === "object" ? parsed : EMPTY_CUSTOM_REVIEWS;
    return reviewCacheParsed;
  } catch {
    return EMPTY_CUSTOM_REVIEWS;
  }
}

function saveReviewToStorage(id: FragranceId, review: CustomerReview) {
  if (typeof window === "undefined") return;
  const current = readStoredReviews();
  const next: Partial<Record<FragranceId, CustomerReview[]>> = {
    ...current,
    [id]: [review, ...(current[id] ?? [])],
  };
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(STORE_CONFIG.storageKeys.customReviews, raw);
    reviewCacheRaw = raw;
    reviewCacheParsed = next;
  } catch {
    // Ignore storage error
  }
  reviewListeners.forEach((cb) => cb());
}

export function ProductReviewsSection({
  fragrance,
}: {
  fragrance: FragranceSKU;
}) {
  const storedByScent = useSyncExternalStore(
    subscribeReviews,
    readStoredReviews,
    () => EMPTY_CUSTOM_REVIEWS
  );

  const [ratingFilter, setRatingFilter] = useState<number | "all">("all");
  const [formOpen, setFormOpen] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [authorCity, setAuthorCity] = useState("");
  const [rating, setRating] = useState(5);
  const [headline, setHeadline] = useState("");
  const [comment, setComment] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const allReviews = useMemo(() => {
    const custom = storedByScent[fragrance.id] ?? [];
    const base = SCENT_REVIEWS[fragrance.id] ?? [];
    return [...custom, ...base];
  }, [storedByScent, fragrance.id]);

  const filteredReviews = useMemo(() => {
    if (ratingFilter === "all") return allReviews;
    return allReviews.filter((r) => r.rating === ratingFilter);
  }, [allReviews, ratingFilter]);

  const { averageRating, breakdown } = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    for (const r of allReviews) {
      counts[r.rating] = (counts[r.rating] ?? 0) + 1;
      sum += r.rating;
    }
    const avg =
      allReviews.length > 0 ? (sum / allReviews.length).toFixed(1) : "4.9";
    return {
      averageRating: avg,
      breakdown: [5, 4, 3, 2, 1].map((stars) => ({
        stars,
        count: counts[stars] ?? 0,
        pct:
          allReviews.length > 0
            ? Math.round(((counts[stars] ?? 0) / allReviews.length) * 100)
            : 0,
      })),
    };
  }, [allReviews]);

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAuthor = sanitizePlainText(authorName, 40);
    const cleanCity = sanitizePlainText(authorCity, 32);
    const cleanTitle = sanitizePlainText(headline, 70);
    const cleanQuote = sanitizePlainText(comment, 260);
    if (cleanAuthor.length < 2 || cleanQuote.length < 8) return;

    saveReviewToStorage(fragrance.id, {
      id: `user-${Date.now()}`,
      author: cleanAuthor,
      city: cleanCity || "India",
      scent: fragrance.name,
      rating,
      title: cleanTitle || undefined,
      quote: cleanQuote,
      verifiedSource: "Customer Review",
      dateLabel: "Just now",
    });

    setAuthorName("");
    setAuthorCity("");
    setHeadline("");
    setComment("");
    setRating(5);
    setFormOpen(false);
    setSubmittedNotice(true);
    window.setTimeout(() => setSubmittedNotice(false), 3500);
  };

  return (
    <section
      id="product-reviews"
      className="scroll-mt-24 border-t border-[rgba(212,175,55,0.16)] bg-[#0E0D0C]/55 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Summary & Star Breakdown */}
          <div className="space-y-6 lg:col-span-4">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-[#D4AF37]">
                Patron Impressions
              </p>
              <h2 className="mt-1.5 font-serif text-3xl text-[#F7F3EB]">
                {fragrance.name} Reviews
              </h2>
            </div>

            <div className="rounded-2xl border border-[rgba(212,175,55,0.22)] bg-[#070708]/90 p-5">
              <div className="flex items-baseline gap-3">
                <span className="tabular-nums font-serif text-5xl text-[#F3E2B3]">
                  {averageRating}
                </span>
                <div>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="h-3.5 w-3.5 fill-[#D4AF37] text-[#D4AF37]"
                      />
                    ))}
                  </div>
                  <p className="mt-1 tabular-nums text-xs text-[#9E968A]">
                    Based on {allReviews.length} verified impressions
                  </p>
                </div>
              </div>

              {/* Star Breakdown Bars */}
              <div className="mt-5 space-y-2">
                {breakdown.map((row) => (
                  <button
                    key={row.stars}
                    type="button"
                    onClick={() =>
                      setRatingFilter((prev) =>
                        prev === row.stars ? "all" : row.stars
                      )
                    }
                    className="flex w-full items-center gap-2.5 text-left text-xs transition-opacity hover:opacity-100"
                  >
                    <span className="tabular-nums w-8 text-[#9E968A]">
                      {row.stars}★
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#1C1A17]">
                      <div
                        style={{ width: `${row.pct}%` }}
                        className="h-full rounded-full bg-[#D4AF37]"
                      />
                    </div>
                    <span className="tabular-nums w-8 text-right text-[#9E968A]">
                      {row.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Write a Review Collapsible Trigger */}
            <div className="rounded-2xl border border-[rgba(212,175,55,0.22)] bg-[#070708]/90">
              <button
                type="button"
                onClick={() => setFormOpen((o) => !o)}
                aria-expanded={formOpen}
                className="flex w-full items-center justify-between px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F3E2B3]"
              >
                <span>Write a Review</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#D4AF37] transition-transform ${
                    formOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {formOpen && (
                  <motion.form
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    onSubmit={handleSubmitReview}
                    className="overflow-hidden border-t border-[rgba(212,175,55,0.16)]"
                  >
                    <div className="space-y-3 p-4">
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          maxLength={40}
                          value={authorName}
                          onChange={(e) => setAuthorName(e.target.value)}
                          placeholder="Your Name"
                          className="rounded-lg border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#9E968A]/60 focus:border-[#D4AF37] focus:outline-none"
                        />
                        <input
                          type="text"
                          maxLength={32}
                          value={authorCity}
                          onChange={(e) => setAuthorCity(e.target.value)}
                          placeholder="City (e.g. Pune)"
                          className="rounded-lg border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#9E968A]/60 focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-[0.14em] text-[#9E968A]">
                          Rating
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((num) => (
                            <button
                              key={num}
                              type="button"
                              onClick={() => setRating(num)}
                              aria-label={`Rate ${num} stars`}
                              className="p-0.5"
                            >
                              <Star
                                className={`h-4 w-4 ${
                                  num <= rating
                                    ? "fill-[#D4AF37] text-[#D4AF37]"
                                    : "text-[#9E968A]/40"
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <input
                        type="text"
                        maxLength={70}
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        placeholder="Short headline (optional)"
                        className="w-full rounded-lg border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#9E968A]/60 focus:border-[#D4AF37] focus:outline-none"
                      />

                      <textarea
                        rows={3}
                        required
                        minLength={8}
                        maxLength={260}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder={`Share how ${fragrance.name} wears on your skin...`}
                        className="w-full resize-none rounded-lg border border-[rgba(212,175,55,0.2)] bg-[#0E0D0C] px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#9E968A]/60 focus:border-[#D4AF37] focus:outline-none"
                      />

                      <button
                        type="submit"
                        className="gold-button w-full rounded-full py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em]"
                      >
                        Publish Review
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {submittedNotice && (
              <p className="flex items-center gap-1.5 text-xs text-[#F3E2B3]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#D4AF37]" />
                Thank you. Your review is now displayed.
              </p>
            )}
          </div>

          {/* Right Review Cards & Rating Filter */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              {(["all", 5, 4] as const).map((val) => {
                const active = ratingFilter === val;
                return (
                  <button
                    key={String(val)}
                    type="button"
                    onClick={() => setRatingFilter(val)}
                    className={`rounded-full border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] transition-colors ${
                      active
                        ? "border-[#D4AF37] bg-[#D4AF37] text-[#070708] font-semibold"
                        : "border-[rgba(212,175,55,0.22)] bg-[#070708] text-[#9E968A] hover:text-[#F7F3EB]"
                    }`}
                  >
                    {val === "all" ? `All (${allReviews.length})` : `${val} Stars`}
                  </button>
                );
              })}
            </div>

            {filteredReviews.length === 0 ? (
              <div className="rounded-2xl border border-[rgba(212,175,55,0.16)] bg-[#070708] p-8 text-center text-xs text-[#9E968A]">
                No reviews match that rating filter yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {filteredReviews.map((review) => (
                  <article
                    key={review.id}
                    className="flex flex-col justify-between rounded-2xl border border-[rgba(212,175,55,0.18)] bg-[#070708]/90 p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: review.rating }).map((_, i) => (
                            <Star
                              key={i}
                              className="h-3 w-3 fill-[#D4AF37] text-[#D4AF37]"
                            />
                          ))}
                        </div>
                        <span className="text-[10px] uppercase tracking-[0.14em] text-[#9E968A]">
                          {review.dateLabel || "Verified"}
                        </span>
                      </div>

                      {review.title && (
                        <h3 className="mt-2.5 font-serif text-lg text-[#F7F3EB]">
                          {review.title}
                        </h3>
                      )}

                      <p className="mt-1.5 text-xs leading-relaxed text-[#9E968A] sm:text-sm">
                        “{review.quote}”
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[rgba(212,175,55,0.12)] pt-3 text-[11px]">
                      <span className="font-medium text-[#F3E2B3]">
                        {review.author}, {review.city}
                      </span>
                      <span className="text-[10px] text-[#D4AF37]">
                        {review.verifiedSource}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
