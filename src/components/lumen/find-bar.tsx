"use client";

import { useEffect, useRef } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FindBar({
  open,
  query,
  activeMatch,
  matches,
  onQuery,
  onFind,
  onClose,
}: {
  open: boolean;
  query: string;
  activeMatch: number;
  matches: number;
  onQuery: (value: string) => void;
  onFind: (forward: boolean) => void;
  onClose: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [open]);

  if (!open) return null;

  return (
    <div className="find-bar no-drag">
      <input
        ref={inputRef}
        value={query}
        aria-label="Find in page"
        placeholder="Find in page"
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onFind(!event.shiftKey);
          }
          if (event.key === "Escape") {
            event.preventDefault();
            onClose();
          }
        }}
      />
      <span className="find-count" aria-live="polite">
        {query ? `${matches ? activeMatch : 0}/${matches}` : ""}
      </span>
      <Button variant="ghost" size="icon-sm" aria-label="Previous match" onClick={() => onFind(false)}>
        <ChevronUp />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Next match" onClick={() => onFind(true)}>
        <ChevronDown />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Close find" onClick={onClose}>
        <X />
      </Button>
    </div>
  );
}
