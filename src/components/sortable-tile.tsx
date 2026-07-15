"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, X } from "lucide-react";

import { LogoTile } from "@/components/logo-tile";
import { cn } from "@/lib/utils";
import type { Customer, SlideLayout } from "@/lib/types";

interface SortableTileProps {
  customer: Customer;
  layout: SlideLayout;
  overrides: Record<string, string>;
  onRemove: (domain: string) => void;
}

/** A draggable, removable logo cell used inside the curation grid. */
export function SortableTile({
  customer,
  layout,
  overrides,
  onRemove,
}: SortableTileProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: customer.domain });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group relative flex aspect-[3/2] items-center justify-center rounded-lg border p-3 shadow-sm transition-shadow",
        isDragging ? "z-10 opacity-80 shadow-lg" : "hover:shadow-md",
      )}
    >
      <LogoTile
        domain={customer.domain}
        name={customer.name}
        mono={layout.mono}
        overrides={overrides}
      />

      {/* Drag handle */}
      <button
        type="button"
        className="absolute left-1 top-1 cursor-grab rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100 active:cursor-grabbing"
        aria-label={`Reorder ${customer.name}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      {/* Remove */}
      <button
        type="button"
        onClick={() => onRemove(customer.domain)}
        className="absolute right-1 top-1 rounded-full bg-background/80 p-0.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
        aria-label={`Remove ${customer.name}`}
      >
        <X className="h-4 w-4" />
      </button>

      <span className="pointer-events-none absolute bottom-1 left-1/2 max-w-[90%] -translate-x-1/2 truncate text-[10px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
        {customer.name}
      </span>
    </div>
  );
}
