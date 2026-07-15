import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { queryCustomers } from "@/lib/query";
import { parseFilter } from "@/lib/filter";
import { getAuthState } from "@/lib/auth";

export const runtime = "nodejs";

/**
 * POST /api/customers/query
 * Body: { filter: CustomerFilter }
 *
 * Runs the (validated) structured filter as a deterministic Supabase query and
 * returns matching customer rows. No AI involved.
 */
export async function POST(request: Request) {
  const auth = await getAuthState();
  if (!auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  let filterInput: unknown;
  try {
    const body = await request.json();
    filterInput = body?.filter;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const filter = parseFilter(filterInput);

  try {
    const admin = createAdminClient();
    const customers = await queryCustomers(admin, filter);
    return NextResponse.json({ customers, count: customers.length, filter });
  } catch (e) {
    return NextResponse.json(
      { error: `Query failed: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}
