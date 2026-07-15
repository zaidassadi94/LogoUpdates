import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthState } from "@/lib/auth";
import type { Customer } from "@/lib/types";

export const runtime = "nodejs";

/**
 * POST /api/customers/by-domains
 * Body: { domains: string[] }
 *
 * Returns customer rows for exact domains, preserving the requested order.
 * Used when loading a preset's saved `ordered_domains`.
 */
export async function POST(request: Request) {
  const auth = await getAuthState();
  if (!auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  let domains: string[] = [];
  try {
    const body = await request.json();
    if (Array.isArray(body?.domains)) {
      domains = body.domains
        .filter((d: unknown): d is string => typeof d === "string")
        .map((d: string) => d.trim().toLowerCase())
        .filter(Boolean);
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (domains.length === 0) {
    return NextResponse.json({ customers: [] });
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("customers")
      .select("*")
      .in("domain", domains);
    if (error) throw error;

    const byDomain = new Map<string, Customer>();
    for (const row of (data ?? []) as Customer[]) {
      byDomain.set(row.domain.toLowerCase(), row);
    }
    // Preserve requested order; synthesize a minimal row for any missing domain
    // so the tile still renders (logo.dev only).
    const customers: Customer[] = domains.map((d) => {
      const found = byDomain.get(d);
      if (found) return found;
      return {
        id: `missing:${d}`,
        name: d,
        domain: d,
        industry: null,
        segment: null,
        region: null,
        country: null,
        is_active: true,
        metadata: null,
        synced_at: new Date().toISOString(),
      };
    });

    return NextResponse.json({ customers });
  } catch (e) {
    return NextResponse.json(
      { error: `Lookup failed: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}
