// Client-safe helpers (no server-only dependencies).

/** Normalize a domain string entered in the browser. */
export function cleanDomainClient(raw: string): string {
  return (raw || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]!
    .trim();
}
