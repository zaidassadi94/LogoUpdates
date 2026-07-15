"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";

import { SortableTile } from "@/components/sortable-tile";
import { computeGrid } from "@/lib/grid";
import type { Customer, SlideLayout } from "@/lib/types";

interface ResultGridProps {
  customers: Customer[];
  layout: SlideLayout;
  overrides: Record<string, string>;
  onReorder: (next: Customer[]) => void;
  onRemove: (domain: string) => void;
}

/**
 * Live, drag-to-reorder preview of the selected logos. Column count mirrors the
 * export via computeGrid so the preview matches the generated slide.
 */
export function ResultGrid({
  customers,
  layout,
  overrides,
  onReorder,
  onRemove,
}: ResultGridProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = customers.findIndex((c) => c.domain === active.id);
    const newIndex = customers.findIndex((c) => c.domain === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(customers, oldIndex, newIndex));
  }

  if (customers.length === 0) {
    return (
      <div className="flex min-h-[240px] flex-col items-center justify-center rounded-lg border border-dashed text-center text-sm text-muted-foreground">
        <p className="font-medium">No logos selected yet</p>
        <p className="mt-1 max-w-xs">
          Use <span className="font-medium">Describe it</span> or{" "}
          <span className="font-medium">Paste names</span> above to populate the
          grid.
        </p>
      </div>
    );
  }

  const { cols } = computeGrid(customers.length, layout);
  const gap = Math.max(4, layout.padding);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <div
        className="rounded-lg border p-4"
        style={{ backgroundColor: layout.background }}
      >
        <SortableContext
          items={customers.map((c) => c.domain)}
          strategy={rectSortingStrategy}
        >
          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gap: `${gap}px`,
            }}
          >
            {customers.map((customer) => (
              <SortableTile
                key={customer.domain}
                customer={customer}
                layout={layout}
                overrides={overrides}
                onRemove={onRemove}
              />
            ))}
          </div>
        </SortableContext>
      </div>
    </DndContext>
  );
}
