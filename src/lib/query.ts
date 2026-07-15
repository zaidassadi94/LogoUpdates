import type { SupabaseClient } from "@supabase/supabase-js";
import type { Customer, CustomerFilter } from "./types";

// ============================================================================
// Deterministic customer query.
//
// This is the ONLY place customers are selected. It takes a validated filter
// (never the LLM directly) and runs it as a plain Supabase query. No AI, no
// row-level guessing — fully auditable and reproducible.
// ============================================================================

/** Strip characters that would break a PostgREST `.or()` filter string. */
function sanitizeKeyword(kw: string): string {
  return kw.replace(/[,().*%]/g, " ").trim();
}

export async function queryCustomers(
  supabase: SupabaseClient,
  filter: CustomerFilter,
): Promise<Customer[]> {
  let q = supabase.from("customers").select("*");

  if (filter.activeOnly) {
    q = q.eq("is_active", true);
  }

  if (filter.regions && filter.regions.length > 0) {
    q = q.in("region", filter.regions);
  }
  if (filter.segments && filter.segments.length > 0) {
    q = q.in("segment", filter.segments);
  }
  if (filter.industries && filter.industries.length > 0) {
    q = q.in("industry", filter.industries);
  }
  if (filter.countries && filter.countries.length > 0) {
    q = q.in("country", filter.countries);
  }

  if (filter.keywords && filter.keywords.length > 0) {
    const clauses: string[] = [];
    for (const raw of filter.keywords) {
      const kw = sanitizeKeyword(raw);
      if (!kw) continue;
      clauses.push(`name.ilike.%${kw}%`);
      clauses.push(`industry.ilike.%${kw}%`);
      clauses.push(`segment.ilike.%${kw}%`);
    }
    if (clauses.length > 0) {
      q = q.or(clauses.join(","));
    }
  }

  q = q.order("name", { ascending: true }).limit(filter.limit);

  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Customer[];
}

/** Distinct non-null values for the filterable columns (for the LLM prompt). */
export async function getDistinctFacets(supabase: SupabaseClient): Promise<{
  regions: string[];
  segments: string[];
  industries: string[];
  countries: string[];
}> {
  const { data, error } = await supabase
    .from("customers")
    .select("region, segment, industry, country")
    .eq("is_active", true);

  if (error) throw error;

  const regions = new Set<string>();
  const segments = new Set<string>();
  const industries = new Set<string>();
  const countries = new Set<string>();

  for (const row of data ?? []) {
    if (row.region) regions.add(row.region);
    if (row.segment) segments.add(row.segment);
    if (row.industry) industries.add(row.industry);
    if (row.country) countries.add(row.country);
  }

  return {
    regions: [...regions].sort(),
    segments: [...segments].sort(),
    industries: [...industries].sort(),
    countries: [...countries].sort(),
  };
}
