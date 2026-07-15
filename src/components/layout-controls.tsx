"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SlideLayout } from "@/lib/types";

interface LayoutControlsProps {
  layout: SlideLayout;
  onChange: (next: SlideLayout) => void;
}

/** Live-updating controls for the slide layout (drive preview + export). */
export function LayoutControls({ layout, onChange }: LayoutControlsProps) {
  function set<K extends keyof SlideLayout>(key: K, value: SlideLayout[K]) {
    onChange({ ...layout, [key]: value });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="slide-title">Slide title</Label>
        <Input
          id="slide-title"
          value={layout.title}
          placeholder="Trusted by leading companies"
          onChange={(e) => set("title", e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Grid</Label>
          <Select
            value={layout.mode}
            onValueChange={(v) => set("mode", v as SlideLayout["mode"])}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto</SelectItem>
              <SelectItem value="fixed">Fixed columns</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cols">Columns</Label>
          <Input
            id="cols"
            type="number"
            min={1}
            max={12}
            disabled={layout.mode !== "fixed"}
            value={layout.cols}
            onChange={(e) =>
              set("cols", Math.max(1, Math.min(12, Number(e.target.value) || 1)))
            }
          />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-md border p-3">
        <div>
          <Label htmlFor="mono" className="cursor-pointer">
            Monochrome
          </Label>
          <p className="text-xs text-muted-foreground">
            Grayscale logos (logo.dev greyscale)
          </p>
        </div>
        <Switch
          id="mono"
          checked={layout.mono}
          onCheckedChange={(v) => set("mono", v)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="bg">Background</Label>
          <div className="flex items-center gap-2">
            <input
              id="bg"
              type="color"
              value={layout.background}
              onChange={(e) => set("background", e.target.value)}
              className="h-10 w-12 cursor-pointer rounded border bg-background"
            />
            <Input
              value={layout.background}
              onChange={(e) => set("background", e.target.value)}
              className="font-mono"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="padding">Cell padding: {layout.padding}</Label>
          <input
            id="padding"
            type="range"
            min={0}
            max={40}
            value={layout.padding}
            onChange={(e) => set("padding", Number(e.target.value))}
            className="mt-3 w-full accent-primary"
          />
        </div>
      </div>
    </div>
  );
}
