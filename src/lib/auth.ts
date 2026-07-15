import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";

// ============================================================================
// Auth + allowlist helpers.
//
// Auth is toggleable via AUTH_ENABLED so the app runs with no login in dev.
// When enabled, a user must be signed in (Supabase Auth) AND their email must
// be present in the `allowlist` table.
//
// ASSUMPTION (noted in README): this is an internal tool, so every allowlisted
// user is treated as an admin for the sync / overrides screens.
// ============================================================================

export function isAuthEnabled(): boolean {
  return process.env.AUTH_ENABLED === "true";
}

export interface AuthState {
  /** True when the caller may use the app. */
  allowed: boolean;
  email: string | null;
  reason?: "disabled" | "ok" | "unauthenticated" | "not-allowlisted";
}

/** Read the signed-in user's email from the request cookies (or null). */
export async function getUserEmail(): Promise<string | null> {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user?.email ?? null;
  } catch {
    return null;
  }
}

async function isEmailAllowlisted(email: string): Promise<boolean> {
  // Use the admin client so the allowlist check itself is not subject to RLS
  // (a not-yet-allowlisted user would otherwise be unable to read the table).
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("allowlist")
    .select("email")
    .eq("email", email.toLowerCase())
    .maybeSingle();
  if (error) return false;
  return Boolean(data);
}

/**
 * Resolve the current caller's authorization state. Call from server routes /
 * layouts to gate access. When AUTH_ENABLED is false, everyone is allowed.
 */
export async function getAuthState(): Promise<AuthState> {
  if (!isAuthEnabled()) {
    return { allowed: true, email: null, reason: "disabled" };
  }

  const email = await getUserEmail();
  if (!email) {
    return { allowed: false, email: null, reason: "unauthenticated" };
  }

  const ok = await isEmailAllowlisted(email);
  return {
    allowed: ok,
    email,
    reason: ok ? "ok" : "not-allowlisted",
  };
}
