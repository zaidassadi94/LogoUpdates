"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Sparkles, Play, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FilterChips } from "@/components/filter-chips";
import { DEFAULT_FILTER, type Customer, type CustomerFilter } from "@/lib/types";

interface DescribeTabProps {
  onSelect: (customers: Customer[], filter: CustomerFilter) => void;
}

const EXAMPLES = [
  "25 fintech companies in North America",
  "luxury brands in EMEA",
  "top 12 enterprise SaaS customers",
];

/**
 * "Describe it" tab: natural language -> structured filter (editable chips) ->
 * deterministic query. The LLM only ever produces the filter.
 */
export function DescribeTab({ onSelect }: DescribeTabProps) {
  const [prompt, setPrompt] = useState("");
  const [filter, setFilter] = useState<CustomerFilter | null>(null);
  const [parsing, setParsing] = useState(false);
  const [running, setRunning] = useState(false);

  async function interpret() {
    if (!prompt.trim()) return;
    setParsing(true);
    try {
      const res = await fetch("/api/parse-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to interpret");
      setFilter({ ...DEFAULT_FILTER, ...data.filter });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setParsing(false);
    }
  }

  async function run() {
    if (!filter) return;
    setRunning(true);
    try {
      const res = await fetch("/api/customers/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filter }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Query failed");
      const customers: Customer[] = data.customers ?? [];
      onSelect(customers, filter);
      toast.success(
        `${customers.length} customer${customers.length === 1 ? "" : "s"} matched`,
      );
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-3">
      <Textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            interpret();
          }
        }}
        placeholder='e.g. "25 fintech companies in North America"'
        className="min-h-[88px]"
      />

      <div className="flex flex-wrap items-center gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => setPrompt(ex)}
            className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted"
          >
            {ex}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <Button onClick={interpret} disabled={parsing || !prompt.trim()}>
          {parsing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          Interpret
        </Button>
        {filter && (
          <Button variant="secondary" onClick={run} disabled={running}>
            {running ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Run query
          </Button>
        )}
      </div>

      {filter && <FilterChips filter={filter} onChange={setFilter} />}
    </div>
  );
}
