import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthState, isAuthEnabled } from "@/lib/auth";
import { parseRosterCsv } from "@/lib/sync";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/sync  (admin-only)
 * Body: { csv?: string }  — optional pasted/uploaded CSV. If absent, fetches
 * ROSTER_CSV_URL.
 *
 * Upserts rows keyed on `domain`, maps unknown columns into `metadata`, and
 * deactivates (never deletes) any customer missing from the latest pull.
 */
export async function POST(request: Request) {
  const auth = await getAuthState();
  // Admin == allowlisted user (internal tool). See src/lib/auth.ts.
  if (isAuthEnabled() && !auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  let csvText = "";
  try {
    const body = await request.json().catch(() => ({}));
    if (typeof body?.csv === "string" && body.csv.trim()) {
      csvText = body.csv;
    }
  } catch {
    /* no body — fall back to ROSTER_CSV_URL */
  }

  if (!csvText) {
    const url = process.env.ROSTER_CSV_URL;
    if (!url) {
      return NextResponse.json(
        {
          error:
            "No CSV provided and ROSTER_CSV_URL is not configured. Paste a CSV or set ROSTER_CSV_URL.",
        },
        { status: 400 },
      );
    }
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Fetch returned ${res.status}`);
      }
      csvText = await res.text();
    } catch (e) {
      return NextResponse.json(
        { error: `Failed to fetch ROSTER_CSV_URL: ${(e as Error).message}` },
        { status: 502 },
      );
    }
  }

  const { records, skipped } = parseRosterCsv(csvText);
  if (records.length === 0) {
    return NextResponse.json(
      { error: "No valid rows found (need at least a 'domain' column)." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const syncedAt = records[0]!.synced_at;

  // 1) Upsert on domain.
  const { error: upsertError } = await admin
    .from("customers")
    .upsert(records, { onConflict: "domain" });
  if (upsertError) {
    return NextResponse.json(
      { error: `Upsert failed: ${upsertError.message}` },
      { status: 500 },
    );
  }

  // 2) Deactivate anything not in this pull (never hard-delete).
  const pulledDomains = records.map((r) => r.domain);
  const inList = `(${pulledDomains.map((d) => `"${d}"`).join(",")})`;
  const { error: deactivateError, count: deactivatedCount } = await admin
    .from("customers")
    .update({ is_active: false }, { count: "exact" })
    .not("domain", "in", inList)
    .eq("is_active", true);
  if (deactivateError) {
    return NextResponse.json(
      { error: `Deactivate step failed: ${deactivateError.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    upserted: records.length,
    deactivated: deactivatedCount ?? 0,
    skipped,
    synced_at: syncedAt,
  });
}

/** GET /api/sync — last-synced summary for the admin screen. */
export async function GET() {
  const auth = await getAuthState();
  if (isAuthEnabled() && !auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  try {
    const admin = createAdminClient();
    const [{ count: total }, { count: active }, latest] = await Promise.all([
      admin.from("customers").select("*", { count: "exact", head: true }),
      admin
        .from("customers")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true),
      admin
        .from("customers")
        .select("synced_at")
        .order("synced_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    return NextResponse.json({
      total: total ?? 0,
      active: active ?? 0,
      last_synced_at: latest.data?.synced_at ?? null,
      roster_csv_configured: Boolean(process.env.ROSTER_CSV_URL),
    });
  } catch (e) {
    return NextResponse.json(
      { error: `Failed to read sync status: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}
