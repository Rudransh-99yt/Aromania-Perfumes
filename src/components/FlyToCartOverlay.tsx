"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ShoppingBag, X } from "lucide-react";
import { FlightInstance, useStore } from "@/context/StoreContext";

const POP_PHASE_MS = 380;
const GLIDE_PHASE_MS = 970;
const FLIGHT_DURATION_MS = POP_PHASE_MS + GLIDE_PHASE_MS; // 1350ms total
const POP_LIFT_PX = 34;

function ParabolicFlaconFlight({
  flight,
  onComplete,
}: {
  flight: FlightInstance;
  onComplete: (flight: FlightInstance) => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sparkRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const completedRef = useRef(false);

  useEffect(() => {
    const startTime = performance.now();
    let rafId = 0;

    // Pop-out apex sits 34px above source rect center; parabolic glide curves from there into live Bag icon center
    const liftedY = Math.max(46, flight.startY - POP_LIFT_PX);
    const midX = (flight.startX + flight.endX) / 2;
    const controlY = Math.max(18, Math.min(liftedY, flight.endY) - 115);

    const evaluateGlidePoint = (p: number) => {
      const eased =
        p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const inv = 1 - eased;
      const x =
        inv * inv * flight.startX +
        2 * inv * eased * midX +
        eased * eased * flight.endX;
      const y =
        inv * inv * liftedY +
        2 * inv * eased * controlY +
        eased * eased * flight.endY;
      return { x, y, eased };
    };

    const tick = (now: number) => {
      const elapsed = Math.min(FLIGHT_DURATION_MS, now - startTime);
      const raw = elapsed / FLIGHT_DURATION_MS;

      let x = flight.startX;
      let y = flight.startY;
      let scale = 0.78;
      let rotate = 0;
      let opacity = 1;

      if (elapsed <= POP_PHASE_MS) {
        // Phase 1 (0ms -> 380ms): Slow-mo pop-out upward & scale up 0.78 -> 1.10, -5deg tilt
        const u = Math.min(1, elapsed / POP_PHASE_MS);
        const popEase = 1 - Math.pow(1 - u, 3);
        x = flight.startX;
        y = flight.startY - (flight.startY - liftedY) * popEase;
        scale = 0.78 + (1.1 - 0.78) * popEase;
        rotate = -5 * popEase;
        opacity = Math.min(1, elapsed / 85);
      } else {
        // Phase 2 (380ms -> 1350ms): Parabolic Bezier glide & continuous shrink 1.10 -> 0.16
        const p = Math.min(1, (elapsed - POP_PHASE_MS) / GLIDE_PHASE_MS);
        const pt = evaluateGlidePoint(p);
        x = pt.x;
        y = pt.y;
        scale = 1.1 - (1.1 - 0.16) * pt.eased;
        rotate = -5 + (14 - -5) * pt.eased;
        opacity = raw <= 0.88 ? 1 : Math.max(0.08, (1 - raw) / 0.12);
      }

      if (cardRef.current) {
        cardRef.current.style.transform = `translate3d(${x - 42}px, ${y - 52}px, 0) scale(${scale}) rotate(${rotate}deg)`;
        cardRef.current.style.opacity = String(opacity);
      }

      // Delicate golden sparks lagging cleanly along the glide arc
      sparkRefs.current.forEach((sparkEl, idx) => {
        if (!sparkEl) return;
        if (elapsed <= POP_PHASE_MS * 0.65 || raw > 0.94) {
          sparkEl.style.opacity = "0";
          return;
        }
        const pNow = Math.max(0, (elapsed - POP_PHASE_MS) / GLIDE_PHASE_MS);
        const lagP = Math.max(0, pNow - (idx + 1) * 0.055);
        const sPos = evaluateGlidePoint(lagP);
        const sparkOpacity = Math.max(
          0,
          (0.85 - idx * 0.13) * (1 - Math.max(0, raw - 0.7) / 0.3)
        );
        const sparkScale = Math.max(0.3, 1.05 - idx * 0.13);
        sparkEl.style.transform = `translate3d(${sPos.x - 4}px, ${sPos.y - 4}px, 0) scale(${sparkScale})`;
        sparkEl.style.opacity = String(sparkOpacity);
      });

      if (raw < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onComplete(flight);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [flight, onComplete]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[80]">
      {[0, 1, 2, 3, 4, 5].map((idx) => (
        <span
          key={idx}
          ref={(el) => {
            sparkRefs.current[idx] = el;
          }}
          style={{
            opacity: 0,
            background:
              "radial-gradient(circle, #F7E8BD 0%, #D4AF37 65%, transparent 100%)",
          }}
          className="fixed left-0 top-0 h-2 w-2 rounded-full will-change-transform"
        />
      ))}

      {/* 84px × 104px Real Product Photo Card */}
      <div
        ref={cardRef}
        style={{
          opacity: 0,
          transformOrigin: "center center",
        }}
        className="fixed left-0 top-0 h-[104px] w-[84px] overflow-hidden rounded-xl border-[1.5px] border-[#D4AF37]/90 bg-[#0E0D0C] shadow-[0_14px_38px_rgba(212,175,55,0.45),0_8px_22px_rgba(0,0,0,0.75)] will-change-transform"
      >
        <Image
          src={flight.imageSrc}
          alt={flight.scentLabel}
          fill
          loading="eager"
          decoding="async"
          sizes="84px"
          className="scale-[1.08] object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-[#070708]/90 via-[#070708]/45 to-transparent"
        />
        <span className="absolute inset-x-1 bottom-1 truncate text-center text-[8px] font-semibold uppercase tracking-[0.16em] text-[#F3E2B3]">
          {flight.sizeLabel}
        </span>
      </div>
    </div>
  );
}

export function FlyToCartOverlay() {
  const { flights, removeFlight, toast, dismissToast, setBagOpen } = useStore();

  const handleComplete = React.useCallback(
    (flight: FlightInstance) => {
      flight.onArrive();
      removeFlight(flight.id);
    },
    [removeFlight]
  );

  return (
    <>
      {flights.map((flight) => (
        <ParabolicFlaconFlight
          key={flight.id}
          flight={flight}
          onComplete={handleComplete}
        />
      ))}

      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-full border border-[rgba(212,175,55,0.35)] bg-[#0E0D0C]/95 px-4 py-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.75)] backdrop-blur-xl"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/20 text-[#F3E2B3]">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <p className="truncate text-xs font-medium text-[#F7F3EB] sm:text-sm">
                  {toast.message}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    dismissToast();
                    setBagOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#070708] transition-colors hover:bg-[#F3E2B3]"
                >
                  <ShoppingBag className="h-3 w-3" />
                  View Bag
                </button>
                <button
                  type="button"
                  onClick={dismissToast}
                  aria-label="Dismiss notification"
                  className="rounded-full p-1 text-[#9E968A] transition-colors hover:text-[#F7F3EB]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
