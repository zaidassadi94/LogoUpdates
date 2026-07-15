import { NextResponse } from "next/server";
import Groq from "groq-sdk";

import { createAdminClient } from "@/lib/supabase/admin";
import { getDistinctFacets } from "@/lib/query";
import { extractJson, parseFilter } from "@/lib/filter";
import { getAuthState } from "@/lib/auth";

export const runtime = "nodejs";

const DEFAULT_MODEL = "llama-3.3-70b-versatile";

/**
 * POST /api/parse-query
 * Body: { prompt: string }
 *
 * Translates natural language into a STRUCTURED FILTER. It never selects or
 * returns customers — that is the deterministic job of /api/customers/query.
 */
export async function POST(request: Request) {
  const auth = await getAuthState();
  if (!auth.allowed) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  let prompt = "";
  try {
    const body = await request.json();
    prompt = typeof body?.prompt === "string" ? body.prompt : "";
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!prompt.trim()) {
    return NextResponse.json({ error: "Missing prompt" }, { status: 400 });
  }

  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json(
      { error: "GROQ_API_KEY is not configured on the server." },
      { status: 500 },
    );
  }

  // Load the DISTINCT values that actually exist so the model maps fuzzy
  // language ("luxury", "fintech", "Europe") onto real column values.
  let facets;
  try {
    const admin = createAdminClient();
    facets = await getDistinctFacets(admin);
  } catch (e) {
    return NextResponse.json(
      { error: `Failed to read roster facets: ${(e as Error).message}` },
      { status: 500 },
    );
  }

  const system = [
    "You translate a marketer's natural-language request for a customer logo",
    "slide into a STRUCTURED FILTER (JSON). You do NOT and CANNOT see or pick",
    "individual customers — you only produce a filter that the application runs",
    "against its database.",
    "",
    "Map fuzzy language onto values that ACTUALLY EXIST in these columns. Only",
    "use values from these lists (verbatim). If a concept has no matching value,",
    "use `keywords` instead. Prefer the structured arrays over keywords when a",
    "clean value exists.",
    "",
    `regions: ${JSON.stringify(facets.regions)}`,
    `segments: ${JSON.stringify(facets.segments)}`,
    `industries: ${JSON.stringify(facets.industries)}`,
    `countries: ${JSON.stringify(facets.countries)}`,
    "",
    "Examples of fuzzy mapping:",
    '- "Europe"/"EMEA" -> regions containing the matching value',
    '- "luxury"/"high-end" -> a matching segment if one exists',
    '- "fintech"/"payments" -> a matching industry if one exists, else keywords',
    "",
    "Return ONLY a JSON object with EXACTLY this shape (no prose, no markdown):",
    "{",
    '  "regions": string[],',
    '  "segments": string[],',
    '  "industries": string[],',
    '  "countries": string[],',
    '  "keywords": string[],',
    '  "activeOnly": boolean,',
    '  "limit": number',
    "}",
    "",
    "Rules:",
    "- activeOnly defaults to true unless the user explicitly wants inactive/churned too.",
    '- limit: extract the number the user asked for (e.g. "25 companies" -> 25). Default 25 if unspecified.',
    "- Omit-as-empty-array any dimension the user did not constrain.",
  ].join("\n");

  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const model = process.env.GROQ_MODEL || DEFAULT_MODEL;

    const completion = await groq.chat.completions.create({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const filter = parseFilter(extractJson(raw));

    return NextResponse.json({ filter });
  } catch (e) {
    return NextResponse.json(
      { error: `Groq request failed: ${(e as Error).message}` },
      { status: 502 },
    );
  }
}
