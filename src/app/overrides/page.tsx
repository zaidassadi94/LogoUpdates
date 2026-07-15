import { Nav } from "@/components/nav";
import { OverridesAdmin } from "@/components/overrides-admin";
import { NotAllowlisted } from "@/components/not-allowlisted";
import { getAuthState, isAuthEnabled } from "@/lib/auth";

export default async function OverridesPage() {
  const auth = isAuthEnabled() ? await getAuthState() : null;

  return (
    <>
      <Nav />
      <main className="container max-w-6xl py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Logo overrides</h1>
          <p className="text-sm text-muted-foreground">
            Pin a correct logo image for domains where logo.dev is wrong.
          </p>
        </div>
        {auth && !auth.allowed ? (
          <NotAllowlisted email={auth.email} />
        ) : (
          <OverridesAdmin />
        )}
      </main>
    </>
  );
}
