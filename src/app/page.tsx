import { Nav } from "@/components/nav";
import { Builder } from "@/components/builder";
import { getAuthState, isAuthEnabled } from "@/lib/auth";
import { NotAllowlisted } from "@/components/not-allowlisted";

export default async function Home() {
  const auth = isAuthEnabled() ? await getAuthState() : null;

  return (
    <>
      <Nav />
      <main className="container max-w-6xl py-8">
        {auth && !auth.allowed ? (
          <NotAllowlisted email={auth.email} />
        ) : (
          <Builder />
        )}
      </main>
    </>
  );
}
