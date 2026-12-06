import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  FRAGRANCES,
  QUIZ_OCCASIONS,
  QUIZ_VIBES,
  recommendFragrances,
  SCENT_REVIEWS,
  STORE_CONFIG,
  TRAY_PACK_SPECS,
} from "@/config/storeConfig";
import {
  detectCardNetwork,
  formatCardNumberDisplay,
} from "@/components/InteractiveCard3D";
import { playSpritzSound } from "@/lib/spritzAudio";

describe("AROMANIA catalog, quiz, card detection, and brand invariants", () => {
  it("exposes all 6 exact AROMANIA Extrait SKUs with Top/Heart/Base notes", () => {
    expect(FRAGRANCES).toHaveLength(6);
    expect(FRAGRANCES.map((f) => f.id)).toEqual([
      "white-oud",
      "vanilla-coffee",
      "black-aura",
      "floral-bloom",
      "fresh-breeze",
      "silky-smooth",
    ]);

    for (const sku of FRAGRANCES) {
      expect(sku.notes.top.length).toBeGreaterThan(0);
      expect(sku.notes.heart.length).toBeGreaterThan(0);
      expect(sku.notes.base.length).toBeGreaterThan(0);
    }
  });

  it("returns distinct Primary and Backup matches across every Scent Finder combination", () => {
    for (const occasion of QUIZ_OCCASIONS) {
      for (const vibe of QUIZ_VIBES) {
        const res = recommendFragrances(occasion.id, vibe.id);
        expect(res.primary.id).not.toBe(res.backup.id);
        expect(res.rationale.length).toBeGreaterThan(20);
      }
    }
  });

  it("detects VISA, MASTERCARD, and RUPAY card networks and formats card digits", () => {
    expect(detectCardNetwork("4532 1234")).toBe("VISA");
    expect(detectCardNetwork("5412 0000")).toBe("MASTERCARD");
    expect(detectCardNetwork("2225 0000")).toBe("MASTERCARD");
    expect(detectCardNetwork("6521 0000")).toBe("RUPAY");
    expect(detectCardNetwork("6074 0000")).toBe("RUPAY");
    expect(formatCardNumberDisplay("45328910")).toBe(
      "4532  8910  ••••  ••••"
    );
  });

  it("enforces zero forbidden words ('Glassy', 'Lorem Ipsum') across UI source", () => {
    const srcDir = path.resolve(process.cwd(), "src");
    const walk = (dir: string): string[] => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      return entries.flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return walk(full);
        if (/\.(ts|tsx|css)$/.test(entry.name) && !entry.name.endsWith(".test.ts")) {
          return [full];
        }
        return [];
      });
    };

    const files = walk(srcDir);
    for (const filePath of files) {
      const text = fs.readFileSync(filePath, "utf8");
      expect(text).not.toMatch(/glassy/i);
      expect(text).not.toMatch(/lorem ipsum/i);
      expect(text).not.toMatch(/\bSparkles\b/);
      expect(text).not.toMatch(/\bWand2\b/);
      expect(text).not.toMatch(/notes graphic/i);
      expect(text).not.toMatch(/atelier page/i);
      expect(text).not.toMatch(/client whatsapp placeholder/i);
      expect(text).not.toMatch(/919876543210/);
      expect(text).not.toMatch(/\bcraftsmanship\b/i);
      expect(text).not.toMatch(/Upload Studio Photos/i);
    }

    expect(STORE_CONFIG.brand.whatsappNumber).toBe("916377612481");
    expect(STORE_CONFIG.brand.whatsappDisplay).toBe("+91 63776 12481");

    expect(TRAY_PACK_SPECS.duo.savingsLabel).toMatch(/100% Cashback/i);
    expect(TRAY_PACK_SPECS.trio.savingsLabel).not.toMatch(/100% Cashback/i);
    expect(TRAY_PACK_SPECS.vault6.savingsLabel).not.toMatch(/100% Cashback/i);
  });

  it("provides 4+ tailored reviews per scent in SCENT_REVIEWS", () => {
    for (const sku of FRAGRANCES) {
      expect(SCENT_REVIEWS[sku.id].length).toBeGreaterThanOrEqual(4);
    }
  });

  it("defines balanced split wordmarks and mist palettes for every SKU and fails spritz audio silently", () => {
    for (const sku of FRAGRANCES) {
      expect(sku.heroWordmark.wordLeft.length).toBeGreaterThan(0);
      expect(sku.heroWordmark.wordRight.length).toBeGreaterThan(0);
      expect(sku.heroWordmark.opacity).toBeGreaterThanOrEqual(0.48);
      expect(sku.heroWordmark.opacity).toBeLessThanOrEqual(0.62);
      expect(sku.mistColors.primary).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(sku.mistColors.secondary).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(sku.shortVibe.length).toBeLessThanOrEqual(24);
    }

    const blackAura = FRAGRANCES.find((f) => f.id === "black-aura");
    expect(blackAura?.mistColors.primary).toBe("#DDE3EC");
    expect(blackAura?.mistColors.secondary).toBe("#FFFFFF");
    expect(blackAura?.mistColors.smokeHex).toBe("#2B2D33");
    expect(blackAura?.heroWordmark.gradient).not.toContain("#B8964C");

    expect(() => playSpritzSound(false)).not.toThrow();
    expect(() => playSpritzSound(true)).not.toThrow();
  });
});
