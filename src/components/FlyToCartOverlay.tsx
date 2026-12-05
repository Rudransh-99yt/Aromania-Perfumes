"use client";

import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ShoppingBag, X } from "lucide-react";
import { FlightInstance, useStore } from "@/context/StoreContext";

const FLIGHT_DURATION_MS = 1250;

function ParabolicFlaconFlight({
  flight,
  onComplete,
}: {
  flight: FlightInstance;
  onComplete: (flight: FlightInstance) => void;
}) {
  const tokenRef = useRef<HTMLDivElement | null>(null);
  const sparkRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const completedRef = useRef(false);

  useEffect(() => {
    const startTime = performance.now();
    let rafId = 0;

    // Quadratic Bezier control point arcs smoothly upward between start and Bag button
    const midX = (flight.startX + flight.endX) / 2;
    const peakY = Math.min(flight.startY, flight.endY) - 135;
    const clampedPeakY = Math.max(24, peakY);

    const evaluateBezier = (t: number) => {
      const inv = 1 - t;
      const x =
        inv * inv * flight.startX +
        2 * inv * t * midX +
        t * t * flight.endX;
      const y =
        inv * inv * flight.startY +
        2 * inv * t * clampedPeakY +
        t * t * flight.endY;
      return { x, y };
    };

    const tick = (now: number) => {
      const raw = Math.min(1, (now - startTime) / FLIGHT_DURATION_MS);
      // Smooth easeInOutCubic pacing over exact 1.25s flight
      const eased =
        raw < 0.5
          ? 4 * raw * raw * raw
          : 1 - Math.pow(-2 * raw + 2, 3) / 2;

      const pos = evaluateBezier(eased);
      const scale = 1.05 - eased * 0.52;
      const rotate = Math.sin(eased * Math.PI) * -14;
      const opacity = raw > 0.92 ? Math.max(0.25, (1 - raw) / 0.08) : 1;

      if (tokenRef.current) {
        tokenRef.current.style.transform = `translate3d(${pos.x - 16}px, ${pos.y - 22}px, 0) scale(${scale}) rotate(${rotate}deg)`;
        tokenRef.current.style.opacity = String(opacity);
      }

      // Faint golden spark trail particles lagging behind the Bezier curve
      sparkRefs.current.forEach((sparkEl, idx) => {
        if (!sparkEl) return;
        const lag = (idx + 1) * 0.045;
        const st = Math.max(0, eased - lag);
        const sPos = evaluateBezier(st);
        const sparkOpacity =
          raw < 0.08 || raw > 0.94
            ? 0
            : Math.max(0, (1 - idx * 0.16) * (1 - raw * 0.35));
        const sparkScale = Math.max(0.35, 1 - idx * 0.14);
        sparkEl.style.transform = `translate3d(${sPos.x - 3}px, ${sPos.y - 3}px, 0) scale(${sparkScale})`;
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
      {[0, 1, 2, 3, 4].map((idx) => (
        <span
          key={idx}
          ref={(el) => {
            sparkRefs.current[idx] = el;
          }}
          style={{
            opacity: 0,
            background: "radial-gradient(circle, #F3E2B3 0%, #D4AF37 70%, transparent 100%)",
          }}
          className="fixed left-0 top-0 h-2 w-2 rounded-full will-change-transform"
        />
      ))}

      <div
        ref={tokenRef}
        style={{ opacity: 0 }}
        className="fixed left-0 top-0 flex h-11 w-8 flex-col items-center justify-center rounded-md border border-[#F3E2B3]/70 bg-[#0E0D0C]/95 shadow-[0_0_24px_rgba(212,175,55,0.55)] will-change-transform"
      >
        <span className="h-2 w-3 rounded-t-sm bg-[#1A1815] border-b border-[#D4AF37]" />
        <span
          className="mt-0.5 h-5 w-5 rounded-[3px] border border-[#D4AF37]/50"
          style={{
            background: `linear-gradient(180deg, #F3E2B3 0%, ${flight.accentColor} 100%)`,
          }}
        />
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

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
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
