import type { CSSProperties } from "react";

export type AgentColors = {
  primary: string;
  secondary: string;
  bottoms: string;
  accent: string;
  skin: string;
  hair: string;
};

/** Outfit palettes — same set as the studio's brand presets. */
export const AGENT_PALETTES: Record<string, Pick<AgentColors, "primary" | "secondary" | "bottoms" | "accent">> = {
  teal: { primary: "#0F172A", secondary: "#0D9488", bottoms: "#334155", accent: "#F59E0B" },
  coral: { primary: "#1E3A8A", secondary: "#F43F5E", bottoms: "#1E293B", accent: "#FBBF24" },
  emerald: { primary: "#065F46", secondary: "#10B981", bottoms: "#0F172A", accent: "#FDE68A" },
  amber: { primary: "#312E81", secondary: "#F59E0B", bottoms: "#1E293B", accent: "#38BDF8" },
  plum: { primary: "#581C87", secondary: "#EC4899", bottoms: "#1E1B4B", accent: "#FDE047" },
  mono: { primary: "#0F172A", secondary: "#475569", bottoms: "#1E293B", accent: "#E2E8F0" },
};

const PALETTE_KEYS = Object.keys(AGENT_PALETTES);
const SKINS = ["#F6D4BE", "#EBB99A", "#E0A382", "#C6865E", "#9C5E3B", "#6B3E26"];
const HAIRS = ["#1E293B", "#3B2820", "#6D4C41", "#B45309", "#475569", "#0F172A"];

/** The Midora-wide assistant (no shop context). */
export const MIDORA_AGENT_COLORS: AgentColors = {
  ...AGENT_PALETTES.teal,
  skin: "#E0A382",
  hair: "#1E293B",
};

const HEX = /^#[0-9a-f]{6}$/i;

function shade(hex: string, percent: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, v + Math.round(2.55 * percent)));
  const r = ch(n >> 16);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return "#" + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1);
}

function mixWithWhite(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (v: number) => Math.round(v + (255 - v) * amount);
  const r = mix(n >> 16);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return "#" + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1);
}

/** CSS custom properties consumed by MidoraAgent and the launcher; inherited by everything below. */
export function agentThemeVars(c: AgentColors): CSSProperties {
  const vars: Record<string, string> = {
    "--agent-primary": c.primary,
    "--agent-secondary": c.secondary,
    "--agent-bottoms": c.bottoms,
    "--agent-bottoms-dark": shade(c.bottoms, -16),
    "--agent-accent": c.accent,
    "--agent-skin": c.skin,
    "--agent-skin-dark": shade(c.skin, -14),
    "--agent-hair": c.hair,
    "--agent-hair-light": shade(c.hair, 18),
    "--agent-tint": mixWithWhite(c.secondary, 0.82),
  };
  return vars as CSSProperties;
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Colours for a shop's agent. A merchant override in `theme_config.metadata.agent`
 * ({ palette?: "coral" | …, primary?, secondary?, … }) wins; otherwise the look is
 * derived from the slug so a shop always keeps the same agent.
 */
export function shopAgentColors(shop: { slug: string; theme_config?: Record<string, unknown> | null }): AgentColors {
  const h = hashString(shop.slug);
  const palette = AGENT_PALETTES[PALETTE_KEYS[h % PALETTE_KEYS.length]];
  const colors: AgentColors = {
    ...palette,
    skin: SKINS[(h >>> 4) % SKINS.length],
    hair: HAIRS[(h >>> 8) % HAIRS.length],
  };

  const meta = shop.theme_config?.metadata;
  const override = meta && typeof meta === "object" ? (meta as { agent?: unknown }).agent : null;
  if (override && typeof override === "object") {
    const o = override as Record<string, unknown>;
    if (typeof o.palette === "string" && AGENT_PALETTES[o.palette]) Object.assign(colors, AGENT_PALETTES[o.palette]);
    for (const key of Object.keys(colors) as (keyof AgentColors)[]) {
      const v = o[key];
      if (typeof v === "string" && HEX.test(v)) colors[key] = v;
    }
  }
  return colors;
}

export function shopAgentThemeVars(shop: { slug: string; theme_config?: Record<string, unknown> | null }): CSSProperties {
  return agentThemeVars(shopAgentColors(shop));
}
