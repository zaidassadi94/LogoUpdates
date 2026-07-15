import { CustomerFilter } from "./types";

// ============================================================================
// Defensive validation / normalization of the structured filter.
//
// The filter is the ONLY thing the LLM produces. It is untrusted, so we parse
// it strictly here before it is ever handed to a database query.
// ============================================================================

const MAX_LIMIT = 200;
const DEFAULT_LIMIT = 25;

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter((v) => v.length > 0)
    .slice(0, 50);
}

/**
 * Coerce arbitrary (LLM- or user-supplied) input into a safe CustomerFilter.
 * Never throws; always returns a usable filter.
 */
export function parseFilter(input: unknown): CustomerFilter {
  const obj = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;

  let limit = Number(obj.limit);
  if (!Number.isFinite(limit) || limit <= 0) limit = DEFAULT_LIMIT;
  limit = Math.min(Math.floor(limit), MAX_LIMIT);

  const activeOnly =
    typeof obj.activeOnly === "boolean" ? obj.activeOnly : true;

  return {
    regions: toStringArray(obj.regions),
    segments: toStringArray(obj.segments),
    industries: toStringArray(obj.industries),
    countries: toStringArray(obj.countries),
    keywords: toStringArray(obj.keywords),
    activeOnly,
    limit,
  };
}

/** Attempt to extract JSON from an LLM response that may include prose/fences. */
export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Fall through to fenced / embedded extraction.
  }
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    try {
      return JSON.parse(fenceMatch[1]!.trim());
    } catch {
      /* ignore */
    }
  }
  const braceMatch = trimmed.match(/\{[\s\S]*\}/);
  if (braceMatch) {
    try {
      return JSON.parse(braceMatch[0]);
    } catch {
      /* ignore */
    }
  }
  return {};
}
