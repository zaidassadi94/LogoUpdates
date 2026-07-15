import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { getAuthState } from "@/lib/auth";

export const runtime = "nodejs";

/**
 * OAuth callback: exchange the code for a session, then verify the signed-in
 * user is allowlisted before letting them in.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const redirect = searchParams.get("redirect") || "/";

  if (code) {
    const supabase = createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  const auth = await getAuthState();
  if (!auth.allowed) {
    // Signed in but not allowlisted — sign back out and show a message.
    const supabase = createClient();
    await supabase.auth.signOut();
    const url = new URL("/login", origin);
    url.searchParams.set("error", "not-allowlisted");
    return NextResponse.redirect(url);
  }

  return NextResponse.redirect(new URL(redirect, origin));
}
