import { NextResponse } from "next/server";
import PptxGenJS from "pptxgenjs";

import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthState } from "@/lib/auth";
import { computeGrid } from "@/lib/grid";
import { logoDevUrl } from "@/lib/logo";
import { DEFAULT_LAYOUT, type SlideLayout } from "@/lib/types";

// Node runtime is REQUIRED: we fetch images server-side and build a binary
// .pptx with pptxgenjs.
export const runtime = "nodejs";
export const maxDuration = 60;

// 16:9 widescreen slide, in inches.
const SLIDE_W = 13.333;
const SLIDE_H = 7.5;
const MARGIN_X = 0.5;
const AREA_TOP = 1.3;
const AREA_BOTTOM = 0.45;

interface ExportBody {
  domains: string[];
  layout?: Partial<SlideLayout>;
}

function normalizeHex(hex: string, fallback = "FFFFFF"): string {
  const cleaned = (hex || "").replace(/[^0-9a-fA-F]/g, "");
  if (cleaned.length === 3) {
    return cleaned
      .split("")
      .map((c) => c + c)
      .join("")
      .toUpperCase();
  }
  if (cleaned.length === 6) return cleaned.toUpperCase();
  return fallback;
}

/** Choose black/white title text for contrast against the background. */
function contrastColor(hex: string): string {
  const h = normalizeHex(hex);
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "111827" : "FFFFFF";
}

async function fetchAsDataUri(url: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/png";
    if (!contentType.startsWith("image/")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0) return null;
    return `data:${contentType};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const auth = await getAuthState();
  if (!auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  let body: ExportBody;
  try {
    body = (await request.json()) as ExportBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const domains = Array.isArray(body.domains)
    ? body.domains
        .filter((d): d is string => typeof d === "string")
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean)
    : [];

  if (domains.length === 0) {
    return NextResponse.json({ error: "No domains provided" }, { status: 400 });
  }

  const layout: SlideLayout = { ...DEFAULT_LAYOUT, ...(body.layout ?? {}) };

  // Look up overrides for the requested domains.
  let overrides: Record<string, string> = {};
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("logo_overrides")
      .select("domain, override_url")
      .in("domain", domains);
    for (const row of data ?? []) {
      overrides[(row.domain as string).toLowerCase()] =
        row.override_url as string;
    }
  } catch {
    // Overrides are best-effort; proceed with logo.dev only.
    overrides = {};
  }

  // Resolve each domain to an image URL (override first, else logo.dev), then
  // fetch server-side to base64 (avoids CORS and keeps the token server-side).
  const images = await Promise.all(
    domains.map(async (domain) => {
      const url =
        overrides[domain] ??
        logoDevUrl(domain, { size: 400, mono: layout.mono, format: "png" });
      const data = await fetchAsDataUri(url);
      return { domain, data };
    }),
  );

  // ---- Build the deck -------------------------------------------------------
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: "LOGODECK_16x9", width: SLIDE_W, height: SLIDE_H });
  pptx.layout = "LOGODECK_16x9";

  const slide = pptx.addSlide();
  const bg = normalizeHex(layout.background);
  slide.background = { color: bg };

  const titleColor = contrastColor(bg);
  if (layout.title?.trim()) {
    slide.addText(layout.title.trim(), {
      x: MARGIN_X,
      y: 0.4,
      w: SLIDE_W - MARGIN_X * 2,
      h: 0.7,
      fontSize: 26,
      bold: true,
      color: titleColor,
      align: "left",
      fontFace: "Arial",
    });
  }

  const { cols, rows } = computeGrid(images.length, layout);
  const areaW = SLIDE_W - MARGIN_X * 2;
  const areaH = SLIDE_H - AREA_TOP - AREA_BOTTOM;
  const cellW = areaW / cols;
  const cellH = areaH / rows;
  const padFrac = Math.min(0.4, Math.max(0, layout.padding / 100));

  images.forEach((img, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const w = cellW * (1 - padFrac);
    const h = cellH * (1 - padFrac);
    const cx = MARGIN_X + c * cellW + cellW / 2;
    const cy = AREA_TOP + r * cellH + cellH / 2;
    const x = cx - w / 2;
    const y = cy - h / 2;

    if (img.data) {
      slide.addImage({
        data: img.data,
        x,
        y,
        w,
        h,
        sizing: { type: "contain", w, h },
      });
    } else {
      // Neutral fallback tile with the company initial.
      slide.addText((img.domain[0] ?? "?").toUpperCase(), {
        x,
        y,
        w,
        h,
        align: "center",
        valign: "middle",
        fontSize: 18,
        bold: true,
        color: "94A3B8",
        fill: { color: titleColor === "FFFFFF" ? "1F2937" : "F1F5F9" },
        line: { color: "CBD5E1", width: 1 },
      });
    }
  });

  const missing = images.filter((i) => !i.data).map((i) => i.domain);

  try {
    const buffer = (await pptx.write({
      outputType: "nodebuffer",
    })) as Buffer;

    const filename = `logodeck-${cols}x${rows}-${images.length}.pptx`;
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "X-Missing-Logos": String(missing.length),
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: `Failed to build .pptx: ${(e as Error).message}` },
      { status: 500 },
    );
  }
}
