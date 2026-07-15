import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthState } from "@/lib/auth";
import { parseFilter } from "@/lib/filter";
import { DEFAULT_LAYOUT, type SlideLayout } from "@/lib/types";

export const runtime = "nodejs";

/** GET /api/presets — list saved presets, newest first. */
export async function GET() {
  const auth = await getAuthState();
  if (!auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("presets")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ presets: data ?? [] });
  } catch (e) {
    return NextResponse.json(
      { error: `Failed to load presets: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}

/** POST /api/presets — create a preset. */
export async function POST(request: Request) {
  const auth = await getAuthState();
  if (!auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "Preset name required" }, { status: 400 });
  }

  const toDomainArray = (v: unknown): string[] =>
    Array.isArray(v)
      ? v
          .filter((x): x is string => typeof x === "string")
          .map((x) => x.trim().toLowerCase())
          .filter(Boolean)
      : [];

  const layout: SlideLayout = { ...DEFAULT_LAYOUT, ...(body?.layout ?? {}) };

  const row = {
    name,
    created_by: auth.email ?? (typeof body?.created_by === "string" ? body.created_by : null),
    filter: body?.filter ? parseFilter(body.filter) : null,
    manual_domains: toDomainArray(body?.manual_domains),
    ordered_domains: toDomainArray(body?.ordered_domains),
    layout,
  };

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("presets")
      .insert(row)
      .select("*")
      .single();
    if (error) throw error;
    return NextResponse.json({ preset: data });
  } catch (e) {
    return NextResponse.json(
      { error: `Failed to save preset: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}

/** DELETE /api/presets?id=... — delete a preset. */
export async function DELETE(request: Request) {
  const auth = await getAuthState();
  if (!auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing preset id" }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin.from("presets").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: `Failed to delete preset: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}
