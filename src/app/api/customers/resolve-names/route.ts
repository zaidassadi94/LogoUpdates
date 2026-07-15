import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { bestMatch } from "@/lib/match";
import { getAuthState } from "@/lib/auth";
import type { Customer } from "@/lib/types";

export const runtime = "nodejs";

const MAX_CANDIDATES = 5000;

/**
 * POST /api/customers/resolve-names
 * Body: { names: string[] }
 *
 * Fuzzy-matches pasted names/domains against the roster so the user can
 * confirm. Returns { resolved, unresolved }.
 */
export async function POST(request: Request) {
  const auth = await getAuthState();
  if (!auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  let names: string[] = [];
  try {
    const body = await request.json();
    if (Array.isArray(body?.names)) {
      names = body.names
        .filter((n: unknown): n is string => typeof n === "string")
        .map((n: string) => n.trim())
        .filter(Boolean);
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (names.length === 0) {
    return NextResponse.json({ resolved: [], unresolved: [] });
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("customers")
      .select("*")
      .eq("is_active", true)
      .limit(MAX_CANDIDATES);
    if (error) throw error;

    const candidates = (data ?? []) as Customer[];

    const resolved: Array<{ input: string; customer: Customer; score: number }> =
      [];
    const unresolved: string[] = [];
    const usedDomains = new Set<string>();

    for (const name of names) {
      const match = bestMatch(name, candidates);
      if (match && !usedDomains.has(match.candidate.domain)) {
        usedDomains.add(match.candidate.domain);
        resolved.push({
          input: name,
          customer: match.candidate,
          score: Number(match.score.toFixed(3)),
        });
      } else if (match) {
        // Already claimed by an earlier line — still count as resolved to that
        // customer, but do not duplicate the tile.
        resolved.push({
          input: name,
          customer: match.candidate,
          score: Number(match.score.toFixed(3)),
        });
      } else {
        unresolved.push(name);
      }
    }

    return NextResponse.json({ resolved, unresolved });
  } catch (e) {
    return NextResponse.json(
      { error: `Resolve failed: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}
