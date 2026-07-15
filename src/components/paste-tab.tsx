"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ListChecks, Loader2, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LogoTile } from "@/components/logo-tile";
import { cleanDomainClient } from "@/lib/client-utils";
import type { Customer } from "@/lib/types";

interface PasteTabProps {
  overrides: Record<string, string>;
  onSelect: (customers: Customer[]) => void;
}

interface Resolved {
  input: string;
  customer: Customer;
  score: number;
}

/**
 * "Paste names" tab: one name per line -> fuzzy resolve against the roster ->
 * confirm resolved logos and manually fix unresolved ones.
 */
export function PasteTab({ overrides, onSelect }: PasteTabProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [resolved, setResolved] = useState<Resolved[]>([]);
  const [unresolved, setUnresolved] = useState<string[]>([]);
  const [manual, setManual] = useState<Customer[]>([]);
  const [domainDraft, setDomainDraft] = useState<Record<string, string>>({});

  async function resolve() {
    const names = text
      .split("\n")
      .map((n) => n.trim())
      .filter(Boolean);
    if (names.length === 0) return;

    setLoading(true);
    try {
      const res = await fetch("/api/customers/resolve-names", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Resolve failed");
      setResolved(data.resolved ?? []);
      setUnresolved(data.unresolved ?? []);
      setManual([]);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function addManual(name: string) {
    const domain = cleanDomainClient(domainDraft[name] ?? "");
    if (!domain) {
      toast.error("Enter a domain (e.g. company.com)");
      return;
    }
    const synthetic: Customer = {
      id: `manual:${domain}`,
      name,
      domain,
      industry: null,
      segment: null,
      region: null,
      country: null,
      is_active: true,
      metadata: null,
      synced_at: new Date().toISOString(),
    };
    setManual((m) => [...m, synthetic]);
    setUnresolved((u) => u.filter((x) => x !== name));
    setDomainDraft((d) => ({ ...d, [name]: "" }));
  }

  function useSelection() {
    // De-duplicate by domain, preserving order (resolved first, then manual).
    const seen = new Set<string>();
    const all: Customer[] = [];
    for (const r of resolved) {
      if (!seen.has(r.customer.domain)) {
        seen.add(r.customer.domain);
        all.push(r.customer);
      }
    }
    for (const m of manual) {
      if (!seen.has(m.domain)) {
        seen.add(m.domain);
        all.push(m);
      }
    }
    if (all.length === 0) {
      toast.error("Nothing resolved yet");
      return;
    }
    onSelect(all);
    toast.success(`${all.length} logos added to the grid`);
  }

  return (
    <div className="space-y-3">
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={"One company per line, e.g.\nStripe\nNotion\nFigma"}
        className="min-h-[120px]"
      />
      <Button onClick={resolve} disabled={loading || !text.trim()}>
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ListChecks className="h-4 w-4" />
        )}
        Resolve names
      </Button>

      {(resolved.length > 0 || manual.length > 0) && (
        <div className="space-y-2 rounded-lg border p-3">
          <p className="text-sm font-medium">
            Resolved ({resolved.length + manual.length})
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[...resolved.map((r) => r.customer), ...manual].map((c) => (
              <div
                key={c.domain}
                className="flex items-center gap-2 rounded-md border p-2"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-muted p-1">
                  <LogoTile
                    domain={c.domain}
                    name={c.name}
                    overrides={overrides}
                    size={64}
                  />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium">
                    {c.name}
                  </span>
                  <span className="block truncate text-[10px] text-muted-foreground">
                    {c.domain}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {unresolved.length > 0 && (
        <div className="space-y-2 rounded-lg border border-dashed p-3">
          <p className="text-sm font-medium">
            Couldn&apos;t match ({unresolved.length}) — add a domain manually
          </p>
          <div className="space-y-2">
            {unresolved.map((name) => (
              <div key={name} className="flex items-center gap-2">
                <Badge variant="outline" className="shrink-0">
                  {name}
                </Badge>
                <Input
                  value={domainDraft[name] ?? ""}
                  onChange={(e) =>
                    setDomainDraft((d) => ({ ...d, [name]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addManual(name);
                  }}
                  placeholder="company.com"
                  className="h-8 max-w-[200px]"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => addManual(name)}
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {(resolved.length > 0 || manual.length > 0) && (
        <Button variant="secondary" onClick={useSelection}>
          Add to grid
        </Button>
      )}
    </div>
  );
}
