import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthState } from "@/lib/auth";
import { cleanDomain } from "@/lib/sync";

export const runtime = "nodejs";

/** GET /api/overrides — list all logo overrides. */
export async function GET() {
  const auth = await getAuthState();
  if (!auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("logo_overrides")
      .select("*")
      .order("domain", { ascending: true });
    if (error) throw error;
    return NextResponse.json({ overrides: data ?? [] });
  } catch (e) {
    return NextResponse.json(
      { error: `Failed to load overrides: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}

/** POST /api/overrides — upsert an override (domain -> override_url). */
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

  const domain = cleanDomain(typeof body?.domain === "string" ? body.domain : "");
  const override_url =
    typeof body?.override_url === "string" ? body.override_url.trim() : "";
  const note = typeof body?.note === "string" ? body.note.trim() : null;

  if (!domain || !override_url) {
    return NextResponse.json(
      { error: "Both domain and override_url are required." },
      { status: 400 },
    );
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("logo_overrides")
      .upsert({ domain, override_url, note }, { onConflict: "domain" })
      .select("*")
      .single();
    if (error) throw error;
    return NextResponse.json({ override: data });
  } catch (e) {
    return NextResponse.json(
      { error: `Failed to save override: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}

/** DELETE /api/overrides?domain=... — remove an override. */
export async function DELETE(request: Request) {
  const auth = await getAuthState();
  if (!auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const domain = cleanDomain(searchParams.get("domain") ?? "");
  if (!domain) {
    return NextResponse.json({ error: "Missing domain" }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from("logo_overrides")
      .delete()
      .eq("domain", domain);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: `Failed to delete override: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}
