"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";

export interface LightboxSlide {
  src: string;
  label: string;
}

interface ProductLightboxProps {
  isOpen: boolean;
  slides: LightboxSlide[];
  activeIndex: number;
  fragranceName: string;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}

export function ProductLightbox({
  isOpen,
  slides,
  activeIndex,
  fragranceName,
  onChangeIndex,
  onClose,
}: ProductLightboxProps) {
  const [zoomed, setZoomed] = useState(false);
  const [panOrigin, setPanOrigin] = useState<{ x: number; y: number }>({
    x: 50,
    y: 50,
  });
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointerStartX = useRef<number | null>(null);

  const safeIndex = Math.max(0, Math.min(slides.length - 1, activeIndex));
  const currentSlide = slides[safeIndex];

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setZoomed(false);
        onClose();
      } else if (e.key === "ArrowLeft") {
        setZoomed(false);
        onChangeIndex((safeIndex - 1 + slides.length) % slides.length);
      } else if (e.key === "ArrowRight") {
        setZoomed(false);
        onChangeIndex((safeIndex + 1) % slides.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, onChangeIndex, safeIndex, slides.length]);

  if (!isOpen || !currentSlide) return null;

  const stepSlide = (delta: number) => {
    setZoomed(false);
    onChangeIndex((safeIndex + delta + slides.length) % slides.length);
  };

  const updateOriginFromEvent = (e: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    const x = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    setPanOrigin({ x, y });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${fragranceName} gallery lightbox`}
      className="fixed inset-0 z-[90] flex flex-col bg-[#050506]/96 backdrop-blur-xl"
    >
      {/* Top Bar: Counter + Scent Name | 1x<->2x Zoom + Close */}
      <div className="flex items-center justify-between gap-3 border-b border-[rgba(212,175,55,0.16)] px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="tabular-nums shrink-0 rounded-full border border-[rgba(212,175,55,0.3)] bg-[#0E0D0C] px-3 py-1 text-xs font-medium text-[#E5C468]">
            {safeIndex + 1} / {slides.length}
          </span>
          <div className="min-w-0">
            <p className="truncate font-serif text-lg text-[#F7F3EB] sm:text-xl">
              {fragranceName}
            </p>
            <p className="hidden truncate text-[11px] uppercase tracking-[0.16em] text-[#DDD6C8]/80 sm:block">
              {currentSlide.label}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPanOrigin({ x: 50, y: 50 });
              setZoomed((z) => !z);
            }}
            aria-label={zoomed ? "Zoom out to 1x" : "Zoom in to 2x"}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[rgba(212,175,55,0.32)] bg-[#0E0D0C] px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#F7F3EB] transition-colors hover:border-[#D4AF37] hover:text-[#E5C468]"
          >
            {zoomed ? (
              <>
                <ZoomOut className="h-3.5 w-3.5 text-[#E5C468]" />
                <span className="tabular-nums">2x</span>
              </>
            ) : (
              <>
                <ZoomIn className="h-3.5 w-3.5 text-[#E5C468]" />
                <span className="tabular-nums">1x</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setZoomed(false);
              onClose();
            }}
            aria-label="Close lightbox"
            className="flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[rgba(212,175,55,0.32)] bg-[#0E0D0C] text-[#F7F3EB] transition-colors hover:border-[#D4AF37] hover:text-[#E5C468]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Center Stage: Click Toggle 2x Zoom + Cursor-Follow Pan + Edge Navigation */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setZoomed(false);
            onClose();
          }
        }}
        className="relative flex flex-1 items-center justify-center overflow-hidden px-3 py-4 sm:px-16"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            stepSlide(-1);
          }}
          aria-label="Previous product image"
          className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.34)] bg-[#070708]/85 text-[#F7F3EB] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:text-[#E5C468] sm:left-6"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div
          ref={stageRef}
          onClick={(e) => {
            e.stopPropagation();
            if (!zoomed) {
              updateOriginFromEvent(e);
              setZoomed(true);
            } else {
              setZoomed(false);
            }
          }}
          onPointerMove={(e) => {
            if (zoomed && e.pointerType === "mouse") {
              updateOriginFromEvent(e);
            }
          }}
          onPointerDown={(e) => {
            if (!zoomed) {
              pointerStartX.current = e.clientX;
            }
          }}
          onPointerUp={(e) => {
            if (zoomed || pointerStartX.current === null) return;
            const dx = e.clientX - pointerStartX.current;
            pointerStartX.current = null;
            if (Math.abs(dx) > 48) {
              stepSlide(dx < 0 ? 1 : -1);
            }
          }}
          onPointerCancel={() => {
            pointerStartX.current = null;
          }}
          className={`relative aspect-[4/5] h-full max-h-[70vh] w-auto max-w-full touch-pan-y select-none overflow-hidden rounded-2xl border border-[rgba(212,175,55,0.28)] bg-[#0E0D0C] shadow-[0_28px_80px_rgba(0,0,0,0.85)] ${
            zoomed ? "cursor-zoom-out" : "cursor-zoom-in"
          }`}
        >
          <Image
            src={currentSlide.src}
            alt={`${fragranceName} — ${currentSlide.label}`}
            fill
            loading="eager"
            fetchPriority="high"
            decoding="async"
            sizes="(max-width: 768px) 95vw, 720px"
            style={{
              transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
              transform: zoomed ? "scale(2)" : "scale(1.06)",
            }}
            className="object-cover transition-transform duration-150 ease-out will-change-transform"
          />
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            stepSlide(1);
          }}
          aria-label="Next product image"
          className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[rgba(212,175,55,0.34)] bg-[#070708]/85 text-[#F7F3EB] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:text-[#E5C468] sm:right-6"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Bottom Thumbnail Strip */}
      <div className="border-t border-[rgba(212,175,55,0.16)] bg-[#070708]/90 px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))]">
        <div className="no-scrollbar mx-auto flex max-w-3xl items-center justify-start gap-2.5 overflow-x-auto sm:justify-center">
          {slides.map((slide, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={slide.src}
                type="button"
                onClick={() => {
                  setZoomed(false);
                  onChangeIndex(idx);
                }}
                aria-label={`Select ${slide.label}`}
                className={`relative aspect-[4/5] h-16 w-14 shrink-0 overflow-hidden rounded-xl border transition-all ${
                  active
                    ? "border-[#D4AF37] opacity-100 ring-1 ring-[#D4AF37]/60"
                    : "border-white/15 opacity-55 hover:opacity-100"
                }`}
              >
                <Image
                  src={slide.src}
                  alt={slide.label}
                  fill
                  loading="lazy"
                  decoding="async"
                  sizes="64px"
                  className="scale-[1.1] object-cover"
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
