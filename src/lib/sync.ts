import Papa from "papaparse";

// ============================================================================
// Roster CSV parsing + mapping.
//
// Primary data path: a Google Sheet published to the web as CSV (a stable URL
// in ROSTER_CSV_URL). We also accept a pasted/uploaded CSV string.
//
// LATER UPGRADE: instead of "publish to web", a Google service-account live
// read (Sheets API with a JWT) would let the team skip the publish step and
// read a private sheet directly. That trades some setup (service-account key,
// sheet sharing) for not needing the CSV to be public. Not implemented here to
// keep this build dependency- and secret-light.
// ============================================================================

/** Canonical customer columns; every other CSV column lands in `metadata`. */
const KNOWN_FIELDS = new Set([
  "name",
  "domain",
  "industry",
  "segment",
  "region",
  "country",
  "is_active",
]);

/** Header aliases -> canonical field. */
const ALIASES: Record<string, string> = {
  company: "name",
  "company name": "name",
  customer: "name",
  account: "name",
  website: "domain",
  url: "domain",
  web: "domain",
  active: "is_active",
  status: "is_active",
  vertical: "industry",
  tier: "segment",
  geo: "region",
};

export interface CustomerUpsert {
  name: string;
  domain: string;
  industry: string | null;
  segment: string | null;
  region: string | null;
  country: string | null;
  is_active: boolean;
  metadata: Record<string, unknown>;
  synced_at: string;
}

export function cleanDomain(raw: string): string {
  return (raw || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]!
    .trim();
}

function parseBool(value: unknown, fallback = true): boolean {
  if (typeof value === "boolean") return value;
  const s = String(value ?? "").trim().toLowerCase();
  if (!s) return fallback;
  if (["false", "no", "0", "inactive", "churned", "n"].includes(s)) return false;
  if (["true", "yes", "1", "active", "y"].includes(s)) return true;
  return fallback;
}

function normalizeKey(key: string): string {
  const k = key.trim().toLowerCase();
  return ALIASES[k] ?? k;
}

/**
 * Parse CSV text into upsert records. Rows without a usable domain are skipped
 * and reported in `skipped`.
 */
export function parseRosterCsv(csv: string): {
  records: CustomerUpsert[];
  skipped: number;
} {
  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const syncedAt = new Date().toISOString();
  const records: CustomerUpsert[] = [];
  const seen = new Set<string>();
  let skipped = 0;

  for (const rawRow of parsed.data) {
    if (!rawRow || typeof rawRow !== "object") {
      skipped++;
      continue;
    }

    const canonical: Record<string, string> = {};
    const metadata: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(rawRow)) {
      if (key == null) continue;
      const nk = normalizeKey(key);
      const v = typeof value === "string" ? value.trim() : value;
      if (KNOWN_FIELDS.has(nk)) {
        canonical[nk] = (v as string) ?? "";
      } else if (v !== "" && v != null) {
        metadata[key.trim()] = v;
      }
    }

    const domain = cleanDomain(canonical.domain ?? "");
    if (!domain) {
      skipped++;
      continue;
    }
    if (seen.has(domain)) {
      // Duplicate domain in the sheet — last one wins, drop earlier.
      const idx = records.findIndex((r) => r.domain === domain);
      if (idx >= 0) records.splice(idx, 1);
    }
    seen.add(domain);

    records.push({
      name: canonical.name?.trim() || domain,
      domain,
      industry: canonical.industry?.trim() || null,
      segment: canonical.segment?.trim() || null,
      region: canonical.region?.trim() || null,
      country: canonical.country?.trim() || null,
      is_active: parseBool(canonical.is_active, true),
      metadata,
      synced_at: syncedAt,
    });
  }

  return { records, skipped };
}
