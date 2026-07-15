"use client";

import { useEffect, useState } from "react";

import { resolveLogoUrl, initialFor } from "@/lib/logo";
import { cn } from "@/lib/utils";

interface LogoTileProps {
  domain: string;
  name: string;
  mono?: boolean;
  overrides?: Record<string, string>;
  className?: string;
  /** logo.dev requested pixel size (also used for the fallback initial). */
  size?: number;
}

/**
 * Renders a customer's logo from logo.dev (or an override), falling back to a
 * neutral tile with the company initial when the image fails to load.
 */
export function LogoTile({
  domain,
  name,
  mono = false,
  overrides = {},
  className,
  size = 200,
}: LogoTileProps) {
  const url = resolveLogoUrl(domain, overrides, { size, mono, format: "png" });
  const [failed, setFailed] = useState(false);

  // Reset the error state if the source inputs change.
  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (failed) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center rounded-md bg-muted text-2xl font-semibold text-muted-foreground",
          className,
        )}
        title={name}
        aria-label={name}
      >
        {initialFor(name || domain)}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={name}
      title={name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn("h-full w-full object-contain", className)}
    />
  );
}
