// ============================================================================
// Shared domain types for LogoDeck.
// ============================================================================

export interface Customer {
  id: string;
  name: string;
  domain: string;
  industry: string | null;
  segment: string | null;
  region: string | null;
  country: string | null;
  is_active: boolean;
  metadata: Record<string, unknown> | null;
  synced_at: string;
}

export interface LogoOverride {
  domain: string;
  override_url: string;
  note: string | null;
}

/**
 * The structured filter produced by /api/parse-query.
 * IMPORTANT: this is the ONLY thing the LLM produces — never customer rows.
 * The app runs this filter deterministically against Supabase.
 */
export interface CustomerFilter {
  regions?: string[];
  segments?: string[];
  industries?: string[];
  countries?: string[];
  keywords?: string[];
  activeOnly: boolean;
  limit: number;
}

/** Layout options that drive both the live preview and the .pptx export. */
export interface SlideLayout {
  /** "auto" derives cols/rows from the logo count. */
  mode: "auto" | "fixed";
  cols: number;
  rows: number;
  mono: boolean;
  background: string; // hex, e.g. "#FFFFFF"
  padding: number; // relative cell padding, 0..40
  title: string;
}

export interface Preset {
  id: string;
  name: string;
  created_by: string | null;
  filter: CustomerFilter | null;
  manual_domains: string[] | null;
  ordered_domains: string[] | null;
  layout: SlideLayout | null;
  created_at: string;
}

export interface ResolveNamesResult {
  resolved: Array<{ input: string; customer: Customer; score: number }>;
  unresolved: string[];
}

export const DEFAULT_LAYOUT: SlideLayout = {
  mode: "auto",
  cols: 5,
  rows: 4,
  mono: false,
  background: "#FFFFFF",
  padding: 12,
  title: "Trusted by leading companies",
};

export const DEFAULT_FILTER: CustomerFilter = {
  regions: [],
  segments: [],
  industries: [],
  countries: [],
  keywords: [],
  activeOnly: true,
  limit: 25,
};
