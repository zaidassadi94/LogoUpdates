import { ShieldAlert } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** Shown to an authenticated user whose email is not in the allowlist. */
export function NotAllowlisted({ email }: { email: string | null }) {
  return (
    <div className="flex justify-center py-16">
      <Card className="max-w-md text-center">
        <CardHeader className="items-center">
          <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <CardTitle>Access not granted</CardTitle>
          <CardDescription>
            {email ? (
              <>
                <span className="font-medium">{email}</span> is signed in but is
                not on the allowlist.
              </>
            ) : (
              "Your account is not on the allowlist."
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Ask an admin to add your email to the{" "}
          <code className="rounded bg-muted px-1 py-0.5">allowlist</code> table
          in Supabase.
        </CardContent>
      </Card>
    </div>
  );
}
