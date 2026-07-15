"use client";

import { useState } from "react";
import { X, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { CustomerFilter } from "@/lib/types";

type ArrayField = "regions" | "segments" | "industries" | "countries" | "keywords";

const ARRAY_FIELDS: { key: ArrayField; label: string }[] = [
  { key: "regions", label: "Regions" },
  { key: "segments", label: "Segments" },
  { key: "industries", label: "Industries" },
  { key: "countries", label: "Countries" },
  { key: "keywords", label: "Keywords" },
];

interface FilterChipsProps {
  filter: CustomerFilter;
  onChange: (next: CustomerFilter) => void;
}

/**
 * Renders the interpreted structured filter as editable chips. The user can
 * tweak the filter before it is run against the roster.
 */
export function FilterChips({ filter, onChange }: FilterChipsProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  function removeValue(field: ArrayField, value: string) {
    onChange({
      ...filter,
      [field]: (filter[field] ?? []).filter((v) => v !== value),
    });
  }

  function addValue(field: ArrayField) {
    const draft = (drafts[field] ?? "").trim();
    if (!draft) return;
    const current = filter[field] ?? [];
    if (!current.includes(draft)) {
      onChange({ ...filter, [field]: [...current, draft] });
    }
    setDrafts((d) => ({ ...d, [field]: "" }));
  }

  return (
    <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
      <p className="text-sm font-medium">Interpreted filter</p>

      <div className="grid gap-3 sm:grid-cols-2">
        {ARRAY_FIELDS.map(({ key, label }) => (
          <div key={key} className="space-y-1.5">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">
              {label}
            </Label>
            <div className="flex flex-wrap items-center gap-1.5">
              {(filter[key] ?? []).map((value) => (
                <Badge key={value} variant="secondary" className="gap-1">
                  {value}
                  <button
                    type="button"
                    onClick={() => removeValue(key, value)}
                    aria-label={`Remove ${value}`}
                    className="opacity-70 hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              <div className="flex items-center gap-1">
                <Input
                  value={drafts[key] ?? ""}
                  onChange={(e) =>
                    setDrafts((d) => ({ ...d, [key]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addValue(key);
                    }
                  }}
                  placeholder="add…"
                  className="h-7 w-24 text-xs"
                />
                <button
                  type="button"
                  onClick={() => addValue(key)}
                  className="rounded p-1 text-muted-foreground hover:bg-muted"
                  aria-label={`Add ${label}`}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t pt-3">
        <div className="flex items-center gap-2">
          <Label htmlFor="limit" className="text-xs">
            Limit
          </Label>
          <Input
            id="limit"
            type="number"
            min={1}
            max={200}
            value={filter.limit}
            onChange={(e) =>
              onChange({
                ...filter,
                limit: Math.max(1, Math.min(200, Number(e.target.value) || 1)),
              })
            }
            className="h-8 w-20"
          />
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="active"
            checked={filter.activeOnly}
            onCheckedChange={(v) => onChange({ ...filter, activeOnly: v })}
          />
          <Label htmlFor="active" className="text-xs">
            Active customers only
          </Label>
        </div>
      </div>
    </div>
  );
}
