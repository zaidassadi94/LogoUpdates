"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { RefreshCw, Upload, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface SyncStatus {
  total: number;
  active: number;
  last_synced_at: string | null;
  roster_csv_configured: boolean;
}

export function SyncAdmin() {
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [csv, setCsv] = useState("");
  const [syncing, setSyncing] = useState(false);

  async function refresh() {
    try {
      const res = await fetch("/api/sync");
      const data = await res.json();
      if (res.ok) setStatus(data);
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function runSync(body?: { csv: string }) {
    setSyncing(true);
    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body ?? {}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed");
      toast.success(
        `Synced: ${data.upserted} upserted, ${data.deactivated} deactivated, ${data.skipped} skipped`,
      );
      setCsv("");
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSyncing(false);
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsv(text);
    toast.info(`Loaded ${file.name} (${text.split("\n").length} lines)`);
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Roster status</CardTitle>
          <CardDescription>
            The roster is synced from a Google Sheet published as CSV.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Total customers</p>
              <p className="text-2xl font-semibold">{status?.total ?? "—"}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Active</p>
              <p className="text-2xl font-semibold">{status?.active ?? "—"}</p>
            </div>
          </div>
          <div className="rounded-md border p-3">
            <p className="text-xs text-muted-foreground">Last synced</p>
            <p className="text-sm font-medium">
              {status?.last_synced_at
                ? new Date(status.last_synced_at).toLocaleString()
                : "Never"}
            </p>
          </div>
          <div className="text-xs text-muted-foreground">
            ROSTER_CSV_URL:{" "}
            {status?.roster_csv_configured ? (
              <span className="font-medium text-foreground">configured</span>
            ) : (
              <span className="font-medium text-destructive">not set</span>
            )}
          </div>

          <Button
            onClick={() => runSync()}
            disabled={syncing || !status?.roster_csv_configured}
            className="w-full"
          >
            {syncing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Sync from ROSTER_CSV_URL
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sync from pasted / uploaded CSV</CardTitle>
          <CardDescription>
            Columns: name, domain, industry, segment, region, country,
            is_active. Extra columns are stored in metadata.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={onFile}
            className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-1.5 file:text-sm hover:file:bg-accent"
          />
          <Textarea
            value={csv}
            onChange={(e) => setCsv(e.target.value)}
            placeholder="name,domain,industry,segment,region,country,is_active&#10;Stripe,stripe.com,Fintech,Enterprise,NA,United States,true"
            className="min-h-[160px] font-mono text-xs"
          />
          <Button
            variant="secondary"
            onClick={() => runSync({ csv })}
            disabled={syncing || !csv.trim()}
            className="w-full"
          >
            {syncing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Sync from CSV
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
