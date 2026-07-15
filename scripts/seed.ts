/**
 * Seed the customers roster (and optionally the allowlist) with sample data.
 *
 * Usage:
 *   npm run seed
 *
 * Requires (from .env.local):
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * Optional:
 *   SEED_ALLOWLIST_EMAILS="you@team.com,teammate@team.com"
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

import { SEED_CUSTOMERS } from "./seed-data";

// Load .env.local (falls back to .env).
config({ path: ".env.local" });
config();

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local",
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });

  const now = new Date().toISOString();
  const rows = SEED_CUSTOMERS.map((c) => ({
    name: c.name,
    domain: c.domain,
    industry: c.industry,
    segment: c.segment,
    region: c.region,
    country: c.country,
    is_active: c.is_active ?? true,
    metadata: {},
    synced_at: now,
  }));

  console.log(`Upserting ${rows.length} sample customers…`);
  const { error } = await supabase
    .from("customers")
    .upsert(rows, { onConflict: "domain" });
  if (error) {
    console.error("Seed failed:", error.message);
    process.exit(1);
  }
  console.log("✓ Customers seeded.");

  const allowlist = (process.env.SEED_ALLOWLIST_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (allowlist.length > 0) {
    const { error: alError } = await supabase
      .from("allowlist")
      .upsert(allowlist.map((email) => ({ email })), { onConflict: "email" });
    if (alError) {
      console.error("Allowlist seed failed:", alError.message);
    } else {
      console.log(`✓ Allowlisted: ${allowlist.join(", ")}`);
    }
  }

  console.log("Done.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
