// ============================================================================
// Lightweight fuzzy name/domain matching used by /api/customers/resolve-names.
//
// Pasted names never match cleanly ("Louis Vuitton" vs "LVMH", "Meta" vs
// "facebook.com"). We normalize aggressively and score with trigram similarity
// plus domain/substring signals, then let the user confirm in the UI.
//
// For very large rosters, swapping this for a Postgres pg_trgm similarity RPC
// is a natural upgrade (see supabase/migrations for the extension).
// ============================================================================

const NOISE_WORDS = new Set([
  "inc",
  "incorporated",
  "llc",
  "ltd",
  "limited",
  "corp",
  "corporation",
  "co",
  "company",
  "group",
  "holdings",
  "the",
  "and",
  "&",
]);

export function normalizeName(input: string): string {
  return input
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !NOISE_WORDS.has(w))
    .join(" ")
    .trim();
}

/** Domain root without TLD, e.g. "notion.so" -> "notion". */
export function domainRoot(domain: string): string {
  const host = domain
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]!;
  const parts = host.split(".");
  return parts.length > 1 ? parts[0]! : host;
}

function trigrams(s: string): Set<string> {
  const padded = `  ${s.replace(/\s+/g, " ")} `;
  const grams = new Set<string>();
  for (let i = 0; i < padded.length - 2; i++) {
    grams.add(padded.slice(i, i + 3));
  }
  return grams;
}

function trigramSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  const ta = trigrams(a);
  const tb = trigrams(b);
  let inter = 0;
  for (const g of ta) if (tb.has(g)) inter++;
  const union = ta.size + tb.size - inter;
  return union === 0 ? 0 : inter / union;
}

export interface MatchCandidate {
  id: string;
  name: string;
  domain: string;
}

export interface ScoredMatch<T extends MatchCandidate> {
  candidate: T;
  score: number;
}

/**
 * Score a single input string against a candidate customer. Returns 0..1.
 */
export function scoreMatch(input: string, candidate: MatchCandidate): number {
  const normInput = normalizeName(input);
  const normName = normalizeName(candidate.name);
  const root = domainRoot(candidate.domain);
  const inputRoot = domainRoot(input);

  if (!normInput) return 0;

  // Exact normalized name.
  if (normInput === normName) return 1;

  // Input looks like / contains the domain (or its root).
  const inputCompact = normInput.replace(/\s+/g, "");
  if (
    inputCompact === root ||
    inputRoot === root ||
    input.toLowerCase().includes(candidate.domain.toLowerCase())
  ) {
    return 0.95;
  }

  // Substring containment either direction.
  let containment = 0;
  if (normName.includes(normInput) || normInput.includes(normName)) {
    containment = 0.8;
  }
  if (normInput.includes(root) || root.includes(inputCompact)) {
    containment = Math.max(containment, 0.7);
  }

  const trigram = Math.max(
    trigramSimilarity(normInput, normName),
    trigramSimilarity(inputCompact, root),
  );

  return Math.max(containment, trigram);
}

/**
 * Find the best-scoring candidate for an input. Returns null when nothing
 * clears the threshold.
 */
export function bestMatch<T extends MatchCandidate>(
  input: string,
  candidates: T[],
  threshold = 0.34,
): ScoredMatch<T> | null {
  let best: ScoredMatch<T> | null = null;
  for (const candidate of candidates) {
    const score = scoreMatch(input, candidate);
    if (!best || score > best.score) {
      best = { candidate, score };
    }
  }
  if (!best || best.score < threshold) return null;
  return best;
}
