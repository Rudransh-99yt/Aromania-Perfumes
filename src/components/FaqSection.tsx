"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";

const FAQ_ITEMS: Array<{ question: string; answer: string }> = [
  {
    question: "How long do Aromania 25% Extrait perfumes last?",
    answer:
      "Formulated at a 25% Extrait oil concentration—more than double standard Eau de Toilettes—each scent is crafted to last up to 10–12 hours on skin and even longer on fabrics in Indian weather.",
  },
  {
    question: "How does the ₹258 Cashback Tester Duo work?",
    answer:
      "Order any 2×10ml Discovery Duo for ₹258 and receive an instant ₹258 cashback voucher code after checkout. Apply it on your next 50ml bottle (₹349) and pay just ₹91. Trio and All-6 Discovery Boxes also include ₹258 bottle credit.",
  },
  {
    question: "How fast is Pan-India delivery?",
    answer:
      "Metro cities typically receive orders in 2–4 business days, and non-metro locations in 4–6 business days. Shipping is complimentary on orders above ₹599 (₹79 below ₹599).",
  },
  {
    question: "Do you offer Cash on Delivery (COD) and UPI discounts?",
    answer:
      "Yes. Prepaid UPI orders unlock an instant 5% extra privilege at checkout. COD is available across serviceable Indian PIN codes with a quick OTP check and a ₹59 handling fee.",
  },
  {
    question: "Are Aromania fragrances unisex?",
    answer:
      "All six signatures are crafted to wear effortlessly across occasions—from crisp daytime citrus (Fresh Breeze) and soft florals (Floral Bloom) to deep evening gourmands and oud (Vanilla Coffee, Black Aura, White Oud, Silky Smooth).",
  },
  {
    question: "What if a bottle arrives damaged in transit?",
    answer:
      "Every bottle is cushioned for safe pan-India transit. If a bottle arrives leaking or broken, share a quick unboxing photo/video within 48 hours of delivery for a free replacement.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faqs"
      className="scroll-mt-24 border-b border-[rgba(212,175,55,0.16)] bg-[#070708] py-16 md:py-24"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h2 className="text-center font-serif text-3xl font-normal text-[#F7F3EB] sm:text-5xl">
          Frequently Asked Questions
        </h2>

        <div className="mt-10 divide-y divide-[rgba(212,175,55,0.16)] border-y border-[rgba(212,175,55,0.16)]">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  onClick={() => setOpenIndex((prev) => (prev === idx ? null : idx))}
                  aria-expanded={isOpen}
                  className="flex min-h-[56px] w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-[#F3E2B3]"
                >
                  <span className="font-serif text-lg text-[#F7F3EB] sm:text-xl">
                    {item.question}
                  </span>
                  <span className="shrink-0 text-[#D4AF37]">
                    {isOpen ? (
                      <Minus className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 pr-8 text-xs leading-relaxed text-[#9E968A] sm:text-sm">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
