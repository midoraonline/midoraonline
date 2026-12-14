"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";

/** The value, `ms` after it stops changing (search boxes call the API once the admin pauses typing). */
export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setV(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return v;
}

/** Labelled dashboard search box with a magnifier icon; same radius and focus ring as every dashboard input. */
export default function SearchField({
  id,
  label,
  value,
  onChange,
  placeholder,
  className = "sm:w-72",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-xs font-semibold text-foreground">
        {label}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          enterKeyHint="search"
          className="h-10 w-full rounded-xl border border-border-input bg-surface pl-9 pr-3 text-sm text-foreground shadow-xs placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/25"
        />
      </div>
    </div>
  );
}
