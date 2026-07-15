import type { SlideLayout } from "./types";

// ============================================================================
// Grid geometry shared by the live preview (CSS grid) and the .pptx export
// (absolute positioning) so what you see matches what you get.
// ============================================================================

/** Aspect ratio of the slide's logo area (width / height). Keep in sync with
 *  the export route's area math. */
export const GRID_AREA_ASPECT = 2.0;

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export interface GridDims {
  cols: number;
  rows: number;
}

/**
 * Decide the column/row counts for `count` logos under the given layout.
 * - "fixed": columns are fixed by the user; rows derive from the count.
 * - "auto": pick a near-square arrangement biased to the slide's aspect.
 */
export function computeGrid(count: number, layout: SlideLayout): GridDims {
  if (count <= 0) return { cols: 1, rows: 1 };

  if (layout.mode === "fixed") {
    const cols = clamp(Math.round(layout.cols) || 1, 1, 12);
    const rows = Math.max(1, Math.ceil(count / cols));
    return { cols, rows };
  }

  let cols = Math.max(1, Math.round(Math.sqrt(count * GRID_AREA_ASPECT)));
  cols = Math.min(cols, count, 8);
  const rows = Math.max(1, Math.ceil(count / cols));
  return { cols, rows };
}
