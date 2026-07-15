import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthState } from "@/lib/auth";
import type { Customer } from "@/lib/types";

export const runtime = "nodejs";

/**
 * GET /api/customers/search?q=...
 * Typeahead for the "add by search" control in the curation grid.
 */
export async function GET(request: Request) {
  const auth = await getAuthState();
  if (!auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (!q) {
    return NextResponse.json({ customers: [] });
  }

  const safe = q.replace(/[,().*%]/g, " ").trim();
  if (!safe) {
    return NextResponse.json({ customers: [] });
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("customers")
      .select("*")
      .or(`name.ilike.%${safe}%,domain.ilike.%${safe}%`)
      .order("is_active", { ascending: false })
      .order("name", { ascending: true })
      .limit(10);
    if (error) throw error;
    return NextResponse.json({ customers: (data ?? []) as Customer[] });
  } catch (e) {
    return NextResponse.json(
      { error: `Search failed: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}
