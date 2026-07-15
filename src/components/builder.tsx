"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, Loader2, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { DescribeTab } from "@/components/describe-tab";
import { PasteTab } from "@/components/paste-tab";
import { ResultGrid } from "@/components/result-grid";
import { LayoutControls } from "@/components/layout-controls";
import { AddBySearch } from "@/components/add-by-search";
import { PresetBar } from "@/components/preset-bar";
import {
  DEFAULT_LAYOUT,
  type Customer,
  type CustomerFilter,
  type Preset,
  type SlideLayout,
} from "@/lib/types";

export function Builder() {
  const [selected, setSelected] = useState<Customer[]>([]);
  const [layout, setLayout] = useState<SlideLayout>(DEFAULT_LAYOUT);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [loadedFilter, setLoadedFilter] = useState<CustomerFilter | null>(null);
  const [exporting, setExporting] = useState(false);
  const [rerunning, setRerunning] = useState(false);

  // Load the override map (domain -> url) once for the grid/tiles.
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/overrides");
        const data = await res.json();
        if (res.ok) {
          const map: Record<string, string> = {};
          for (const o of data.overrides ?? []) {
            map[o.domain.toLowerCase()] = o.override_url;
          }
          setOverrides(map);
        }
      } catch {
        /* ignore */
      }
    })();
  }, []);

  const existingDomains = new Set(selected.map((c) => c.domain));

  function addCustomer(customer: Customer) {
    if (existingDomains.has(customer.domain)) return;
    setSelected((s) => [...s, customer]);
  }

  function removeDomain(domain: string) {
    setSelected((s) => s.filter((c) => c.domain !== domain));
  }

  async function loadPreset(preset: Preset) {
    setLayout({ ...DEFAULT_LAYOUT, ...(preset.layout ?? {}) });
    setLoadedFilter(preset.filter ?? null);
    const domains = preset.ordered_domains ?? preset.manual_domains ?? [];
    if (domains.length === 0) {
      setSelected([]);
      return;
    }
    try {
      const res = await fetch("/api/customers/by-domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domains }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load preset");
      setSelected(data.customers ?? []);
      toast.success(`Loaded preset "${preset.name}"`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function rerunFilter() {
    if (!loadedFilter) return;
    setRerunning(true);
    try {
      const res = await fetch("/api/customers/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filter: loadedFilter }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Re-run failed");
      setSelected(data.customers ?? []);
      toast.success(`Re-ran filter — ${data.customers?.length ?? 0} matched`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setRerunning(false);
    }
  }

  async function exportPptx() {
    if (selected.length === 0) {
      toast.error("Add some logos first");
      return;
    }
    setExporting(true);
    try {
      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domains: selected.map((c) => c.domain),
          layout,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Export failed");
      }
      const missing = Number(res.headers.get("X-Missing-Logos") || "0");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `logodeck-${selected.length}-logos.pptx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      if (missing > 0) {
        toast.warning(
          `Exported — ${missing} logo${missing === 1 ? "" : "s"} unavailable and shown as initials.`,
        );
      } else {
        toast.success("PowerPoint exported");
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      {/* Left: inputs + preview */}
      <div className="space-y-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Build a logo slide</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="describe">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="describe">Describe it</TabsTrigger>
                <TabsTrigger value="paste">Paste names</TabsTrigger>
              </TabsList>
              <TabsContent value="describe">
                <DescribeTab
                  onSelect={(customers, filter) => {
                    setSelected(customers);
                    setLoadedFilter(filter);
                  }}
                />
              </TabsContent>
              <TabsContent value="paste">
                <PasteTab
                  overrides={overrides}
                  onSelect={(customers) => {
                    setSelected(customers);
                    setLoadedFilter(null);
                  }}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2">
              Curation grid
              <Badge variant="secondary">{selected.length}</Badge>
            </CardTitle>
            {loadedFilter && (
              <Button
                variant="ghost"
                size="sm"
                onClick={rerunFilter}
                disabled={rerunning}
              >
                {rerunning ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Re-run filter
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            <AddBySearch
              onAdd={addCustomer}
              existingDomains={existingDomains}
              overrides={overrides}
            />
            <ResultGrid
              customers={selected}
              layout={layout}
              overrides={overrides}
              onReorder={setSelected}
              onRemove={removeDomain}
            />
          </CardContent>
        </Card>
      </div>

      {/* Right: layout + actions */}
      <div className="space-y-6">
        <Card className="lg:sticky lg:top-20">
          <CardHeader className="pb-3">
            <CardTitle>Layout</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <LayoutControls layout={layout} onChange={setLayout} />

            <div className="space-y-2 border-t pt-4">
              <Button
                className="w-full"
                onClick={exportPptx}
                disabled={exporting || selected.length === 0}
              >
                {exporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Export to PowerPoint
              </Button>
              <PresetBar
                disabled={selected.length === 0}
                buildPayload={() => ({
                  ordered_domains: selected.map((c) => c.domain),
                  manual_domains: selected.map((c) => c.domain),
                  filter: loadedFilter,
                  layout,
                })}
                onLoad={loadPreset}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
