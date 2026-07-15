// ============================================================================
// logo.dev URL helpers.
//
// The publishable token is safe in the browser. Always prefer a
// `logo_overrides.override_url` for a domain when one exists (checked by the
// caller / components) before falling back to these logo.dev URLs.
// ============================================================================

const LOGODEV_BASE = "https://img.logo.dev";

export const LOGODEV_TOKEN = process.env.NEXT_PUBLIC_LOGODEV_TOKEN ?? "";

export interface LogoUrlOptions {
  size?: number;
  mono?: boolean;
  format?: "png" | "webp" | "jpg";
  theme?: "light" | "dark";
}

/**
 * Build a logo.dev image URL for a domain.
 * `greyscale=true` renders the mono variant used by the "mono" layout toggle.
 */
export function logoDevUrl(domain: string, opts: LogoUrlOptions = {}): string {
  const { size = 200, mono = false, format = "png", theme } = opts;
  const params = new URLSearchParams();
  params.set("token", LOGODEV_TOKEN);
  params.set("size", String(size));
  params.set("format", format);
  if (mono) params.set("greyscale", "true");
  if (theme) params.set("theme", theme);
  return `${LOGODEV_BASE}/${encodeURIComponent(domain)}?${params.toString()}`;
}

/**
 * Resolve the best logo URL for a domain: an override if present, otherwise
 * logo.dev. Pass a map of overrides (domain -> override_url).
 */
export function resolveLogoUrl(
  domain: string,
  overrides: Record<string, string>,
  opts: LogoUrlOptions = {},
): string {
  const override = overrides[domain.toLowerCase()];
  if (override) return override;
  return logoDevUrl(domain, opts);
}

/** First letter used for the neutral fallback tile. */
export function initialFor(nameOrDomain: string): string {
  const trimmed = (nameOrDomain ?? "").trim();
  return trimmed ? trimmed[0]!.toUpperCase() : "?";
}
