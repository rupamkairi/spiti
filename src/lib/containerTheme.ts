import type { CSSProperties } from "react";

/**
 * Container themes are palettes scoped to a room or folder. They restyle the
 * whole app shell while the user is inside that room or folder: surfaces,
 * ink, accents and an optional background pattern or uploaded image.
 *
 * Presets are declared in `src/index.css` under `[data-container-theme]`.
 * Custom themes are derived in JS from two colors (base + accent) so the
 * palette always keeps readable contrast in both light and dark house modes.
 *
 * Keep the preset ids in sync with `containerThemeValidator` in
 * `convex/lib/validators.ts` and the palettes in `src/index.css`.
 */
export const CONTAINER_THEMES = [
  {
    id: "house",
    name: "House",
    blurb: "Follow the house theme",
  },
  {
    id: "clay",
    name: "Clay",
    blurb: "Warm terracotta",
  },
  {
    id: "cobalt",
    name: "Cobalt",
    blurb: "Deep blue",
  },
  {
    id: "plum",
    name: "Plum",
    blurb: "Muted violet",
  },
  {
    id: "teal",
    name: "Teal",
    blurb: "Cool sea green",
  },
  {
    id: "amber",
    name: "Amber",
    blurb: "Golden light",
  },
  {
    id: "rose",
    name: "Rose",
    blurb: "Dusty pink",
  },
] as const;

export type ContainerThemeChoice = (typeof CONTAINER_THEMES)[number]["id"];
export type ContainerThemeId = Exclude<ContainerThemeChoice, "house">;

export type CustomThemeConfig = {
  base: string;
  accent: string;
  backgroundStorageId?: string;
};

export type AppliedContainerTheme =
  | { kind: "preset"; id: ContainerThemeId }
  | {
      kind: "custom";
      config: { base: string; accent: string };
      backgroundUrl: string | null;
    };

export function isContainerThemeId(
  value: string | null | undefined,
): value is ContainerThemeId {
  return (
    typeof value === "string" &&
    value !== "house" &&
    CONTAINER_THEMES.some((theme) => theme.id === value)
  );
}

/** Stored value → the `data-container-theme` value (undefined = house/custom). */
export function containerThemeOf(
  value: string | null | undefined,
): ContainerThemeId | undefined {
  return isContainerThemeId(value) ? value : undefined;
}

export function containerThemeLabel(
  value: string | null | undefined,
): string {
  if (value === "custom") return "Custom";
  if (!isContainerThemeId(value)) return "House";
  return CONTAINER_THEMES.find((theme) => theme.id === value)?.name ?? "House";
}

/** Resolve a stored folder theme into what the shell should render. */
export function resolveContainerTheme(
  theme: string | null | undefined,
  custom:
    | { base?: string; accent?: string }
    | null
    | undefined,
  backgroundUrl: string | null | undefined,
): AppliedContainerTheme | undefined {
  if (theme === "custom") {
    const base = normalizeHexColor(custom?.base);
    const accent = normalizeHexColor(custom?.accent);
    if (base && accent) {
      return {
        kind: "custom",
        config: { base, accent },
        backgroundUrl: backgroundUrl ?? null,
      };
    }
    return undefined;
  }
  const preset = containerThemeOf(theme);
  return preset ? { kind: "preset", id: preset } : undefined;
}

export function appliedThemesEqual(
  a: AppliedContainerTheme | undefined,
  b: AppliedContainerTheme | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.kind === "preset" && b.kind === "preset") return a.id === b.id;
  if (a.kind === "custom" && b.kind === "custom") {
    return (
      a.config.base === b.config.base &&
      a.config.accent === b.config.accent &&
      a.backgroundUrl === b.backgroundUrl
    );
  }
  return false;
}

/* ---------- Hex / color helpers ---------- */

type RGB = { r: number; g: number; b: number };

export function normalizeHexColor(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const match = /^#?([0-9a-f]{6})$/i.exec(value.trim());
  return match ? `#${match[1].toLowerCase()}` : null;
}

function hexToRgb(hex: string): RGB | null {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return null;
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

function rgbToHex({ r, g, b }: RGB): string {
  const channel = (n: number) =>
    Math.min(255, Math.max(0, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

function mix(a: RGB, b: RGB, amount: number): RGB {
  const t = Math.min(1, Math.max(0, amount));
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

function channelLuminance(value: number): number {
  const srgb = value / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function luminance({ r, g, b }: RGB): number {
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

function contrastRatio(a: RGB, b: RGB): number {
  const la = luminance(a);
  const lb = luminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

const LIGHT_INKS: RGB[] = [
  { r: 250, g: 248, b: 243 },
  { r: 255, g: 255, b: 255 },
];
const DARK_INKS: RGB[] = [
  { r: 24, g: 23, b: 21 },
  { r: 0, g: 0, b: 0 },
];

/** Pick the most readable ink (light or dark) for a surface color. */
function pickInk(background: RGB): RGB {
  let best = LIGHT_INKS[0];
  let bestRatio = 0;
  for (const candidate of [...LIGHT_INKS, ...DARK_INKS]) {
    const ratio = contrastRatio(background, candidate);
    if (ratio > bestRatio) {
      best = candidate;
      bestRatio = ratio;
    }
  }
  return best;
}

/** Nudge a color toward black or white until it has enough contrast. */
function ensureContrast(color: RGB, against: RGB, minimum: number): RGB {
  if (contrastRatio(color, against) >= minimum) return color;
  const target =
    contrastRatio(against, DARK_INKS[1]) >= contrastRatio(against, LIGHT_INKS[1])
      ? DARK_INKS[1]
      : LIGHT_INKS[1];
  for (let step = 1; step <= 10; step += 1) {
    const candidate = mix(color, target, step / 10);
    if (contrastRatio(candidate, against) >= minimum) return candidate;
  }
  return target;
}

export type CustomPaletteMode = "light" | "dark";

const FALLBACK_BASE = { r: 244, g: 239, b: 230 };
const FALLBACK_ACCENT = { r: 63, g: 107, b: 87 };

/**
 * Generate the full container palette from two chosen colors. Surfaces are
 * derived from the base color, ink flips for readability, and accents are
 * nudged only when they would be unreadable against the base.
 */
export function deriveCustomPaletteTokens(
  baseHex: string,
  accentHex: string,
  mode: CustomPaletteMode,
): Record<string, string> {
  const base = hexToRgb(baseHex) ?? FALLBACK_BASE;
  const accentInput = hexToRgb(accentHex) ?? FALLBACK_ACCENT;

  const ink = pickInk(base);
  const base200 = mix(base, ink, mode === "light" ? 0.045 : 0.055);
  const base300 = mix(base, ink, mode === "light" ? 0.1 : 0.12);

  const primary = ensureContrast(accentInput, base, 3);
  const primaryContent = pickInk(primary);

  const secondary = ensureContrast(mix(primary, base, 0.38), base, 2.4);
  const secondaryContent = pickInk(secondary);

  const accent = ensureContrast(mix(primary, base, 0.55), base, 2.2);
  const accentContent = pickInk(accent);

  const neutral = mix(base, ink, 0.85);
  const neutralContent = pickInk(neutral);

  return {
    "--color-base-100": rgbToHex(base),
    "--color-base-200": rgbToHex(base200),
    "--color-base-300": rgbToHex(base300),
    "--color-base-content": rgbToHex(ink),
    "--color-primary": rgbToHex(primary),
    "--color-primary-content": rgbToHex(primaryContent),
    "--color-secondary": rgbToHex(secondary),
    "--color-secondary-content": rgbToHex(secondaryContent),
    "--color-accent": rgbToHex(accent),
    "--color-accent-content": rgbToHex(accentContent),
    "--color-neutral": rgbToHex(neutral),
    "--color-neutral-content": rgbToHex(neutralContent),
    "--container-pattern": "none",
    "--container-pattern-size": "auto",
  };
}

type CustomSurfaceVariant = "tile" | "page" | "preview";

type CustomSurfaceOptions = {
  base: string;
  accent: string;
  mode: CustomPaletteMode;
  backgroundUrl?: string | null;
  variant?: CustomSurfaceVariant;
};

/**
 * Inline style for a custom-themed surface. `tile` only exposes the color
 * tokens; `page` and `preview` also paint the base surface and, when present,
 * the uploaded background image behind a legibility scrim.
 */
export function customThemeStyle({
  base,
  accent,
  mode,
  backgroundUrl,
  variant = "tile",
}: CustomSurfaceOptions): CSSProperties {
  const tokens = deriveCustomPaletteTokens(base, accent, mode);
  if (variant === "tile") {
    return tokens;
  }

  const style: Record<string, string> = {
    ...tokens,
    backgroundColor: "var(--color-base-100)",
  };

  if (backgroundUrl) {
    const baseRgb = hexToRgb(base) ?? FALLBACK_BASE;
    const alpha = variant === "page" ? 0.84 : 0.8;
    const scrim = `rgba(${Math.round(baseRgb.r)}, ${Math.round(
      baseRgb.g,
    )}, ${Math.round(baseRgb.b)}, ${alpha})`;
    const safeUrl = backgroundUrl.replace(/"/g, "%22");
    style.backgroundImage = `linear-gradient(${scrim}, ${scrim}), url("${safeUrl}")`;
    style.backgroundSize = "cover";
    style.backgroundPosition = "center";
    style.backgroundRepeat = "no-repeat";
    if (variant === "page") {
      style.backgroundAttachment = "fixed";
    }
  }

  return style;
}

export const THEME_BACKGROUND_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const MAX_THEME_BACKGROUND_BYTES = 5 * 1024 * 1024;
