"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import type { SpritzMistPalette } from "@/config/storeConfig";

export interface SpritzMistCanvasHandle {
  triggerBurst: (
    originX: number,
    originY: number,
    palette: SpritzMistPalette
  ) => void;
  getCanvasRect: () => DOMRect | null;
}

interface NozzleFlash {
  x: number;
  y: number;
  age: number;
  duration: number;
  ringDuration: number;
  primary: string;
  shockwaveHex: string;
}

interface MistParticle {
  kind: "jet" | "veil" | "smoke" | "dust";
  x: number;
  y: number;
  vx: number;
  vy: number;
  startRadius: number;
  endRadius: number;
  alphaMax: number;
  age: number;
  life: number;
  drag: number;
  gravity: number;
  seed: number;
  spriteKey: string;
}

const MAX_LIVE_PARTICLES = 320;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const parsed = Number.parseInt(clean, 16);
  if (Number.isNaN(parsed)) return [243, 226, 179];
  return [(parsed >> 16) & 255, (parsed >> 8) & 255, parsed & 255];
}

function createRadialSprite(
  hex: string,
  kind: "jet" | "veil" | "smoke" | "dust"
): HTMLCanvasElement {
  const size = kind === "dust" ? 36 : kind === "jet" ? 84 : 116;
  const half = size / 2;
  const offscreen = document.createElement("canvas");
  offscreen.width = size;
  offscreen.height = size;

  const ctx = offscreen.getContext("2d");
  if (!ctx) return offscreen;

  const [r, g, b] = hexToRgb(hex);
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);

  if (kind === "dust") {
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.24, `rgba(${r}, ${g}, ${b}, 0.94)`);
    grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.36)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  } else if (kind === "jet") {
    grad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
    grad.addColorStop(0.24, `rgba(${r}, ${g}, ${b}, 0.72)`);
    grad.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, 0.32)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  } else if (kind === "smoke") {
    // Charcoal / slate obsidian volume rendered gently with source-over
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.72)`);
    grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.38)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  } else {
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.62)`);
    grad.addColorStop(0.44, `rgba(${r}, ${g}, ${b}, 0.30)`);
    grad.addColorStop(0.76, `rgba(${r}, ${g}, ${b}, 0.08)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return offscreen;
}

export const SpritzMistCanvas = forwardRef<SpritzMistCanvasHandle>(
  function SpritzMistCanvas(_, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<MistParticle[]>([]);
    const flashesRef = useRef<NozzleFlash[]>([]);
    const spriteCacheRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
    const rafIdRef = useRef<number | null>(null);
    const lastTsRef = useRef<number>(0);

    const getSprite = (
      hex: string,
      kind: "jet" | "veil" | "smoke" | "dust"
    ): HTMLCanvasElement => {
      const key = `${kind}:${hex}`;
      const existing = spriteCacheRef.current.get(key);
      if (existing) return existing;
      const created = createRadialSprite(hex, kind);
      spriteCacheRef.current.set(key, created);
      return created;
    };

    const ensureLoopRunning = () => {
      if (rafIdRef.current !== null) return;
      lastTsRef.current = performance.now();

      const step = (now: number) => {
        const canvas = canvasRef.current;
        if (!canvas) {
          rafIdRef.current = null;
          return;
        }

        // Clamp dt >= 0 because rAF `now` can slightly precede performance.now() on frame 1
        const dt = Math.max(0, Math.min((now - lastTsRef.current) / 1000, 0.05));
        lastTsRef.current = now;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssWidth = canvas.width / dpr;
        const cssHeight = canvas.height / dpr;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          rafIdRef.current = null;
          return;
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssWidth, cssHeight);

        // Layer 1: 140ms Bright Incandescent Nozzle Flash + Expanding Shockwave Ring
        const nextFlashes: NozzleFlash[] = [];
        for (const flash of flashesRef.current) {
          flash.age += dt;
          if (flash.age >= flash.ringDuration) continue;
          nextFlashes.push(flash);

          const [pr, pg, pb] = hexToRgb(flash.primary);
          const [sr, sg, sb] = hexToRgb(flash.shockwaveHex);

          if (flash.age < flash.duration) {
            const fp = Math.max(0, Math.min(1, flash.age / flash.duration));
            const flashAlpha = Math.max(
              0,
              Math.min(1, (1 - Math.pow(fp, 1.35)) * 0.96)
            );
            const flashR = 12 + fp * 38;
            const grad = ctx.createRadialGradient(
              flash.x,
              flash.y,
              0,
              flash.x,
              flash.y,
              flashR
            );
            grad.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha.toFixed(4)})`);
            grad.addColorStop(
              0.38,
              `rgba(${pr}, ${pg}, ${pb}, ${(flashAlpha * 0.85).toFixed(4)})`
            );
            grad.addColorStop(1, `rgba(${pr}, ${pg}, ${pb}, 0)`);

            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(flash.x, flash.y, flashR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          const rp = Math.max(0, Math.min(1, flash.age / flash.ringDuration));
          const eased = 1 - Math.pow(1 - rp, 3);
          const radius = 8 + eased * 88;
          const ringAlpha = Math.max(0, Math.min(1, (1 - eased) * 0.8));

          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.beginPath();
          ctx.arc(flash.x, flash.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, ${ringAlpha.toFixed(4)})`;
          ctx.lineWidth = Math.max(0.75, 2.3 * (1 - rp));
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(flash.x, flash.y, radius * 0.66, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(ringAlpha * 0.5).toFixed(4)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
          ctx.restore();
        }
        flashesRef.current = nextFlashes;

        // Layers 2 & 3: Pressurized Aerosol V-Cone + Volumetric Vapor + Shimmer Dust
        const nextParticles: MistParticle[] = [];

        for (const pt of particlesRef.current) {
          pt.age += dt;
          if (pt.age < 0) {
            nextParticles.push(pt);
            continue;
          }
          if (pt.age >= pt.life) continue;
          nextParticles.push(pt);

          const dragFactor = Math.exp(-pt.drag * dt);
          pt.vx *= dragFactor;
          pt.vy *= dragFactor;

          if (pt.kind === "dust") {
            const sway = pt.age * 3.1 + pt.seed;
            pt.vx += Math.sin(sway) * 14 * dt;
            if (pt.age > 0.34) {
              pt.vy += pt.gravity * dt;
            }
          } else if (pt.kind === "veil" || pt.kind === "smoke") {
            const swirl = pt.age * 2.1 + pt.seed;
            pt.vx += Math.sin(swirl) * 22 * dt;
            pt.vy += (Math.cos(swirl * 0.85) * 12 - 14) * dt;
          } else {
            pt.vx += Math.sin(pt.age * 5 + pt.seed) * 10 * dt;
            pt.vy += pt.gravity * dt;
          }

          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;

          const progress = Math.max(0, Math.min(1, pt.age / pt.life));
          const radius =
            pt.startRadius +
            (pt.endRadius - pt.startRadius) *
              Math.pow(progress, pt.kind === "dust" ? 0.45 : 0.6);

          const fadeIn =
            pt.kind === "jet"
              ? Math.min(progress / 0.04, 1)
              : Math.min(progress / 0.09, 1);
          const fadeOut = Math.pow(
            Math.max(0, 1 - progress),
            pt.kind === "jet" ? 1.35 : 1.5
          );
          const twinkle =
            pt.kind === "dust"
              ? 0.65 + 0.35 * Math.sin(pt.age * 11 + pt.seed)
              : 1;

          const alpha = Math.max(0, Math.min(1, pt.alphaMax * fadeIn * fadeOut * twinkle));
          if (!Number.isFinite(alpha) || alpha <= 0.005) continue;

          const [spriteKind, hex] = pt.spriteKey.split(":") as [
            "jet" | "veil" | "smoke" | "dust",
            string,
          ];
          const sprite = getSprite(hex, spriteKind);

          ctx.save();
          ctx.globalCompositeOperation =
            pt.kind === "smoke"
              ? "source-over"
              : pt.kind === "dust"
                ? "lighter"
                : "screen";
          ctx.globalAlpha = Math.min(1, alpha);
          ctx.drawImage(
            sprite,
            pt.x - radius,
            pt.y - radius,
            radius * 2,
            radius * 2
          );
          ctx.restore();
        }

        particlesRef.current = nextParticles;

        if (
          particlesRef.current.length > 0 ||
          flashesRef.current.length > 0
        ) {
          rafIdRef.current = requestAnimationFrame(step);
        } else {
          ctx.clearRect(0, 0, cssWidth, cssHeight);
          rafIdRef.current = null;
        }
      };

      rafIdRef.current = requestAnimationFrame(step);
    };

    useImperativeHandle(ref, () => ({
      getCanvasRect: () => canvasRef.current?.getBoundingClientRect() ?? null,
      triggerBurst: (originX, originY, palette) => {
        flashesRef.current.push({
          x: originX,
          y: originY,
          age: 0,
          duration: 0.14,
          ringDuration: 0.44,
          primary: palette.primary,
          shockwaveHex: palette.shockwaveHex,
        });

        // Sharp pressurized 92° aerosol V-cone fanning straight up out of the black cap
        const halfConeRad = (46 * Math.PI) / 180;
        const mistAccent = palette.highlight ?? palette.secondary;

        // Optional Obsidian Smoked Charcoal depth clouds (only for Black Aura)
        if (palette.smokeHex) {
          const smokeSecond = palette.smokeSecondaryHex ?? palette.smokeHex;
          for (let i = 0; i < 16; i += 1) {
            const theta =
              -Math.PI / 2 + (Math.random() * 2 - 1) * (halfConeRad * 0.92);
            const speed = 155 + Math.random() * 195;
            const hex = i % 2 === 0 ? palette.smokeHex : smokeSecond;
            particlesRef.current.push({
              kind: "smoke",
              x: originX + (Math.random() - 0.5) * 6,
              y: originY + (Math.random() - 0.5) * 4,
              vx: Math.cos(theta) * speed,
              vy: Math.sin(theta) * speed,
              startRadius: 16 + Math.random() * 10,
              endRadius: 56 + Math.random() * 34,
              alphaMax: 0.5 + Math.random() * 0.18,
              age: -(0.015 + Math.random() * 0.055),
              life: 1.65 + Math.random() * 0.55,
              drag: 2.25 + Math.random() * 0.5,
              gravity: 0,
              seed: Math.random() * Math.PI * 2,
              spriteKey: `smoke:${hex}`,
            });
          }
        }

        // Layer 2: 32 high-contrast pressurized V-cone jet clouds (0–500ms blast, 0.58-0.80 alpha)
        for (let i = 0; i < 32; i += 1) {
          const ratio = (i / 31) * 2 - 1;
          const jitter = (Math.random() - 0.5) * 0.16;
          const theta = -Math.PI / 2 + ratio * halfConeRad + jitter;
          const speed = 340 + Math.random() * 320;
          const color =
            i % 3 === 0 ? "#FFFFFF" : i % 2 === 0 ? palette.primary : palette.secondary;

          particlesRef.current.push({
            kind: "jet",
            x: originX + (Math.random() - 0.5) * 4,
            y: originY,
            vx: Math.cos(theta) * speed,
            vy: Math.sin(theta) * speed,
            startRadius: 7 + Math.random() * 5,
            endRadius: 32 + Math.random() * 22,
            alphaMax: 0.58 + Math.random() * 0.22,
            age: -(Math.random() * 0.02),
            life: 0.52 + Math.random() * 0.42,
            drag: 3.5 + Math.random() * 0.85,
            gravity: 6,
            seed: Math.random() * Math.PI * 2,
            spriteKey: `jet:${color}`,
          });
        }

        // Layer 3a: 24 swirling scent-tinted vapor clouds
        for (let i = 0; i < 24; i += 1) {
          const theta =
            -Math.PI / 2 + (Math.random() * 2 - 1) * (halfConeRad * 1.02);
          const speed = 165 + Math.random() * 195;
          const color = i % 2 === 0 ? palette.primary : palette.secondary;

          particlesRef.current.push({
            kind: "veil",
            x: originX + (Math.random() - 0.5) * 8,
            y: originY - 2,
            vx: Math.cos(theta) * speed,
            vy: Math.sin(theta) * speed,
            startRadius: 15 + Math.random() * 9,
            endRadius: 54 + Math.random() * 34,
            alphaMax: 0.38 + Math.random() * 0.18,
            age: -(0.02 + Math.random() * 0.075),
            life: 1.75 + Math.random() * 0.5,
            drag: 2.15 + Math.random() * 0.5,
            gravity: 0,
            seed: Math.random() * Math.PI * 2,
            spriteKey: `veil:${color}`,
          });
        }

        // Layer 3b: 40 slow-falling twinkling micro-droplets (up to 2.2s)
        for (let i = 0; i < 40; i += 1) {
          const theta =
            -Math.PI / 2 + (Math.random() * 2 - 1) * (halfConeRad * 1.15);
          const speed = 220 + Math.random() * 280;
          const color =
            i % 3 === 0 ? mistAccent : i % 2 === 0 ? palette.primary : "#FFFFFF";

          particlesRef.current.push({
            kind: "dust",
            x: originX + (Math.random() - 0.5) * 8,
            y: originY - 2,
            vx: Math.cos(theta) * speed,
            vy: Math.sin(theta) * speed,
            startRadius: 2.2 + Math.random() * 2.2,
            endRadius: 3.4 + Math.random() * 3.0,
            alphaMax: 0.78 + Math.random() * 0.22,
            age: -(Math.random() * 0.05),
            life: 1.55 + Math.random() * 0.65,
            drag: 2.65 + Math.random() * 0.7,
            gravity: 22 + Math.random() * 14,
            seed: Math.random() * Math.PI * 2,
            spriteKey: `dust:${color}`,
          });
        }

        if (particlesRef.current.length > MAX_LIVE_PARTICLES) {
          particlesRef.current.splice(
            0,
            particlesRef.current.length - MAX_LIVE_PARTICLES
          );
        }

        ensureLoopRunning();
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const syncSize = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(rect.width * dpr));
        const h = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
      };

      syncSize();
      const observer = new ResizeObserver(syncSize);
      observer.observe(canvas);
      window.addEventListener("resize", syncSize, { passive: true });

      const spriteCache = spriteCacheRef.current;
      return () => {
        observer.disconnect();
        window.removeEventListener("resize", syncSize);
        if (rafIdRef.current !== null) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
        spriteCache.clear();
        particlesRef.current = [];
        flashesRef.current = [];
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-40 h-full w-full overflow-visible"
      />
    );
  }
);
