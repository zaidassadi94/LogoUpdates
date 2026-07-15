import Link from "next/link";
import { LayoutGrid, ImageOff, RefreshCw } from "lucide-react";

import { getAuthState, isAuthEnabled } from "@/lib/auth";
import { Button } from "@/components/ui/button";

/**
 * Top navigation. Server component so it can read the current auth state and
 * show the signed-in user / sign-out control when AUTH_ENABLED.
 */
export async function Nav() {
  const authEnabled = isAuthEnabled();
  const auth = authEnabled ? await getAuthState() : null;

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-6xl items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <LayoutGrid className="h-4 w-4" />
            </span>
            LogoDeck
          </Link>
          <nav className="hidden items-center gap-1 text-sm sm:flex">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <LayoutGrid className="mr-1 h-4 w-4" /> Builder
              </Button>
            </Link>
            <Link href="/overrides">
              <Button variant="ghost" size="sm">
                <ImageOff className="mr-1 h-4 w-4" /> Overrides
              </Button>
            </Link>
            <Link href="/sync">
              <Button variant="ghost" size="sm">
                <RefreshCw className="mr-1 h-4 w-4" /> Sync
              </Button>
            </Link>
          </nav>
        </div>

        {authEnabled && auth?.email ? (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="hidden sm:inline">{auth.email}</span>
            <form action="/auth/signout" method="post">
              <Button variant="outline" size="sm" type="submit">
                Sign out
              </Button>
            </form>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            {authEnabled ? "" : "Auth disabled (dev)"}
          </span>
        )}
      </div>
    </header>
  );
}
