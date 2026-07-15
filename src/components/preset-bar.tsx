"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save, FolderOpen, Trash2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CustomerFilter, Preset, SlideLayout } from "@/lib/types";

interface PresetBarProps {
  buildPayload: () => {
    ordered_domains: string[];
    manual_domains: string[];
    filter: CustomerFilter | null;
    layout: SlideLayout;
  };
  onLoad: (preset: Preset) => void;
  disabled?: boolean;
}

export function PresetBar({ buildPayload, onLoad, disabled }: PresetBarProps) {
  const [presets, setPresets] = useState<Preset[]>([]);
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingList, setLoadingList] = useState(false);

  async function refresh() {
    setLoadingList(true);
    try {
      const res = await fetch("/api/presets");
      const data = await res.json();
      if (res.ok) setPresets(data.presets ?? []);
    } catch {
      /* ignore */
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function save() {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = buildPayload();
      const res = await fetch("/api/presets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast.success(`Preset "${name.trim()}" saved`);
      setName("");
      setSaveOpen(false);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string, presetName: string) {
    try {
      const res = await fetch(`/api/presets?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Delete failed");
      }
      toast.success(`Deleted "${presetName}"`);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" disabled={disabled}>
            <Save className="h-4 w-4" /> Save as preset
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save preset</DialogTitle>
            <DialogDescription>
              Saves the current selection order, layout, and (if used) the
              structured filter so it can be re-run against a fresh roster later.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="preset-name">Preset name</Label>
            <Input
              id="preset-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
              placeholder="Q3 EMEA luxury logos"
            />
          </div>
          <DialogFooter>
            <Button onClick={save} disabled={saving || !name.trim()}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DropdownMenu onOpenChange={(o) => o && refresh()}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            <FolderOpen className="h-4 w-4" /> Load preset
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel>Saved presets</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {loadingList && (
            <div className="px-2 py-1.5 text-sm text-muted-foreground">
              Loading…
            </div>
          )}
          {!loadingList && presets.length === 0 && (
            <div className="px-2 py-1.5 text-sm text-muted-foreground">
              No presets yet.
            </div>
          )}
          {presets.map((p) => (
            <div key={p.id} className="flex items-center">
              <DropdownMenuItem
                className="flex-1"
                onSelect={() => onLoad(p)}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{p.name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {(p.ordered_domains?.length ?? 0)} logos
                    {p.filter ? " · filter" : ""}
                  </div>
                </div>
              </DropdownMenuItem>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  remove(p.id, p.name);
                }}
                className="mr-1 rounded p-1 text-muted-foreground hover:text-destructive"
                aria-label={`Delete ${p.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
