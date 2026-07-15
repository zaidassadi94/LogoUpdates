"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2, Save, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { logoDevUrl } from "@/lib/logo";
import { cleanDomainClient } from "@/lib/client-utils";
import type { LogoOverride } from "@/lib/types";

export function OverridesAdmin() {
  const [overrides, setOverrides] = useState<LogoOverride[]>([]);
  const [domain, setDomain] = useState("");
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  async function refresh() {
    try {
      const res = await fetch("/api/overrides");
      const data = await res.json();
      if (res.ok) setOverrides(data.overrides ?? []);
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function save() {
    const d = cleanDomainClient(domain);
    if (!d || !url.trim()) {
      toast.error("Domain and override URL are required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/overrides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: d, override_url: url.trim(), note }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast.success(`Override saved for ${d}`);
      setDomain("");
      setUrl("");
      setNote("");
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(d: string) {
    try {
      const res = await fetch(
        `/api/overrides?domain=${encodeURIComponent(d)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Delete failed");
      }
      toast.success(`Removed override for ${d}`);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const previewDomain = cleanDomainClient(domain);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Add / edit override</CardTitle>
          <CardDescription>
            When logo.dev returns the wrong logo (wrong variant, colored vs
            mono), pin a specific image URL for that domain.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ov-domain">Domain</Label>
            <Input
              id="ov-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="stripe.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ov-url">Override image URL</Label>
            <Input
              id="ov-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://.../logo.png"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ov-note">Note (optional)</Label>
            <Input
              id="ov-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Uses the mono wordmark"
            />
          </div>

          {(previewDomain || url) && (
            <div className="flex items-center gap-6 rounded-md border p-3">
              <div className="text-center">
                <p className="mb-1 text-xs text-muted-foreground">logo.dev</p>
                <div className="flex h-16 w-24 items-center justify-center rounded bg-muted p-2">
                  {previewDomain ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoDevUrl(previewDomain, { size: 128 })}
                      alt="logo.dev preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </div>
              </div>
              <div className="text-center">
                <p className="mb-1 text-xs text-muted-foreground">Override</p>
                <div className="flex h-16 w-24 items-center justify-center rounded bg-muted p-2">
                  {url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={url}
                      alt="override preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </div>
              </div>
            </div>
          )}

          <Button onClick={save} disabled={saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save override
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Existing overrides ({overrides.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {overrides.length === 0 && (
            <p className="text-sm text-muted-foreground">No overrides yet.</p>
          )}
          {overrides.map((o) => (
            <div
              key={o.domain}
              className="flex items-center gap-3 rounded-md border p-2"
            >
              <div className="flex h-10 w-14 items-center justify-center rounded bg-muted p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={o.override_url}
                  alt={o.domain}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{o.domain}</p>
                {o.note && (
                  <p className="truncate text-xs text-muted-foreground">
                    {o.note}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => remove(o.domain)}
                aria-label={`Delete ${o.domain}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
