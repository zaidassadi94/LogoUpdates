"use client";

import { useEffect, useRef, useState } from "react";
import { Search, Plus } from "lucide-react";

import { Input } from "@/components/ui/input";
import { LogoTile } from "@/components/logo-tile";
import type { Customer } from "@/lib/types";

interface AddBySearchProps {
  onAdd: (customer: Customer) => void;
  existingDomains: Set<string>;
  overrides: Record<string, string>;
}

/** Type a name/domain to find and add a single customer to the grid. */
export function AddBySearch({
  onAdd,
  existingDomains,
  overrides,
}: AddBySearchProps) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setResults([]);
      return;
    }
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/customers/search?q=${encodeURIComponent(term)}`,
        );
        const data = await res.json();
        setResults(data.customers ?? []);
        setOpen(true);
      } catch {
        setResults([]);
      }
    }, 250);
    return () => clearTimeout(handle);
  }, [q]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function handleAdd(customer: Customer) {
    onAdd(customer);
    setQ("");
    setResults([]);
    setOpen(false);
  }

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          placeholder="Add a customer by name or domain…"
          className="pl-8"
        />
      </div>

      {open && results.length > 0 && (
        <div className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md border bg-popover p-1 shadow-md">
          {results.map((c) => {
            const already = existingDomains.has(c.domain);
            return (
              <button
                key={c.domain}
                type="button"
                disabled={already}
                onClick={() => handleAdd(c)}
                className="flex w-full items-center gap-3 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent disabled:opacity-50"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-muted p-1">
                  <LogoTile
                    domain={c.domain}
                    name={c.name}
                    overrides={overrides}
                    size={64}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{c.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {c.domain}
                    {c.region ? ` · ${c.region}` : ""}
                    {c.segment ? ` · ${c.segment}` : ""}
                  </span>
                </span>
                {already ? (
                  <span className="text-xs text-muted-foreground">Added</span>
                ) : (
                  <Plus className="h-4 w-4 text-muted-foreground" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
