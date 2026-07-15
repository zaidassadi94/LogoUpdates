import { Nav } from "@/components/nav";
import { SyncAdmin } from "@/components/sync-admin";
import { NotAllowlisted } from "@/components/not-allowlisted";
import { getAuthState, isAuthEnabled } from "@/lib/auth";

export default async function SyncPage() {
  const auth = isAuthEnabled() ? await getAuthState() : null;

  return (
    <>
      <Nav />
      <main className="container max-w-6xl py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Roster sync</h1>
          <p className="text-sm text-muted-foreground">
            Pull the latest customer roster from the published Google Sheet CSV.
          </p>
        </div>
        {auth && !auth.allowed ? (
          <NotAllowlisted email={auth.email} />
        ) : (
          <SyncAdmin />
        )}
      </main>
    </>
  );
}
