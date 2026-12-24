"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { Search } from "lucide-react";
import { fetchGoogleSuggestions, looksLikeAddress } from "@/lib/search";
import { subscribeBrowser, getBrowserSnapshot, looksLikeUrl } from "@/lib/lumen";
import { suggestionsFromGoogle } from "@/lib/suggest";
import { cn } from "@/lib/utils";

export function useGoogleSuggestions(query: string, enabled: boolean) {
  const allowed = useSyncExternalStore(subscribeBrowser, () => getBrowserSnapshot()?.onlineSuggestions, () => false);
  const [result, setResult] = useState({ q: "", items: [] as string[] });
  const text = query.trim();
  const q = enabled && allowed && text.length >= 3 && !looksLikeAddress(text) &&
    !looksLikeUrl(text) && !/[@/\\]/.test(text) ? text : "";

  useEffect(() => {
    if (!q) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetchGoogleSuggestions(q, controller.signal)
        .then((items) => {
          if (!controller.signal.aborted) setResult({ q, items: suggestionsFromGoogle([q, items]) });
        })
        .catch(() => {
          if (!controller.signal.aborted) setResult({ q, items: [] });
        });
    }, 220);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [q]);

  return q && result.q === q ? result.items : [];
}

function SuggestionLabel({ query, suggestion }: { query: string; suggestion: string }) {
  const typed = query.trim();
  if (typed && suggestion.toLowerCase().startsWith(typed.toLowerCase())) {
    return (
      <span className="min-w-0 truncate">
        <span>{suggestion.slice(0, typed.length)}</span>
        <span className="font-semibold">{suggestion.slice(typed.length)}</span>
      </span>
    );
  }
  return <span className="min-w-0 truncate font-semibold">{suggestion}</span>;
}

export function SuggestionMenu({
  id,
  query,
  suggestions,
  activeIndex,
  onActive,
  onPick,
  className,
}: {
  id: string;
  query: string;
  suggestions: string[];
  activeIndex: number;
  onActive: (index: number) => void;
  onPick: (suggestion: string) => void;
  className?: string;
}) {
  if (!suggestions.length) return null;
  return (
    <ul
      id={id}
      role="listbox"
      aria-label="Google suggestions"
      className={cn("suggest-menu", className)}
    >
      {suggestions.map((suggestion, index) => (
        <li key={`${suggestion}-${index}`} role="presentation">
          <button
            type="button"
            role="option"
            aria-selected={index === activeIndex}
            className="suggest-item"
            data-active={index === activeIndex ? "true" : "false"}
            onMouseEnter={() => onActive(index)}
            onMouseDown={(event) => {
              event.preventDefault();
              onPick(suggestion);
            }}
          >
            <Search className="size-3.5 shrink-0 text-[var(--muted-ink)]" />
            <SuggestionLabel query={query} suggestion={suggestion} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function PortalSuggestionMenu({
  anchorRef,
  open,
  ...menu
}: {
  anchorRef: RefObject<HTMLElement | null>;
  open: boolean;
  id: string;
  query: string;
  suggestions: string[];
  activeIndex: number;
  onActive: (index: number) => void;
  onPick: (suggestion: string) => void;
}) {
  const [box, setBox] = useState<{ top: number; left: number; width: number } | null>(null);

  useEffect(() => {
    const anchor = anchorRef.current;
    if (!open || !anchor) {
      setBox(null);
      return;
    }
    const update = () => {
      const node = anchorRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      setBox({ top: rect.bottom + 6, left: rect.left, width: rect.width });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [anchorRef, open, menu.suggestions.length]);

  if (!open || !box || typeof document === "undefined") return null;
  return createPortal(
    <div
      className="suggest-portal"
      style={{ top: box.top, left: box.left, width: Math.max(box.width, 280) }}
    >
      <SuggestionMenu {...menu} />
    </div>,
    document.body,
  );
}

export function moveSuggestIndex(current: number, delta: number, length: number) {
  if (length <= 0) return -1;
  if (current < 0) return delta > 0 ? 0 : length - 1;
  return (current + delta + length) % length;
}

export function suggestionFromKey(
  event: KeyboardEvent<HTMLInputElement>,
  suggestions: string[],
  activeIndex: number,
) {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    return {
      index: moveSuggestIndex(activeIndex, event.key === "ArrowDown" ? 1 : -1, suggestions.length),
      pick: null as string | null,
    };
  }
  if ((event.key === "Tab" || event.key === "ArrowRight") && suggestions.length) {
    const chosen = suggestions[activeIndex] ?? suggestions[0];
    if (event.key === "Tab" || event.currentTarget.selectionStart === event.currentTarget.value.length) {
      event.preventDefault();
      return { index: activeIndex < 0 ? 0 : activeIndex, pick: chosen };
    }
  }
  if (event.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
    event.preventDefault();
    return { index: activeIndex, pick: suggestions[activeIndex] };
  }
  return null;
}

export function SearchSuggestField({
  id,
  value,
  onChange,
  onSubmit,
  placeholder,
  autoFocus,
  className,
  inputClassName,
  leading,
  trailing,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  placeholder: string;
  autoFocus?: boolean;
  className?: string;
  inputClassName?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const suggestions = useGoogleSuggestions(value, open);
  const rootRef = useRef<HTMLFormElement>(null);



  const submit = (next: string) => {
    const query = next.trim();
    if (!query) return;
    setOpen(false);
    onSubmit(query);
  };

  return (
    <form
      ref={rootRef}
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        submit(activeIndex >= 0 ? suggestions[activeIndex] ?? value : value);
      }}
    >
      <div className="relative z-10 flex items-center gap-3 px-4 pt-4">
        {leading ?? <Search className="size-4 text-[var(--muted-ink)]" />}
        <input
          id={id}
          value={value}
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-expanded={open && suggestions.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          placeholder={placeholder}
          className={inputClassName}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            window.setTimeout(() => {
              if (!rootRef.current?.contains(document.activeElement)) setOpen(false);
            }, 0);
          }}
          onChange={(event) => {
            setOpen(true);
            setActiveIndex(-1);
            onChange(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              setActiveIndex(-1);
              return;
            }
            const action = suggestionFromKey(event, suggestions, activeIndex);
            if (!action) return;
            setActiveIndex(action.index);
            if (action.pick) {
              onChange(action.pick);
              if (event.key !== "Tab" && event.key !== "ArrowRight") submit(action.pick);
            }
          }}
        />
      </div>
      {trailing}
      {open ? (
        <SuggestionMenu
          id={listId}
          query={value}
          suggestions={suggestions}
          activeIndex={activeIndex}
          onActive={setActiveIndex}
          onPick={submit}
          className="relative z-10"
        />
      ) : null}
    </form>
  );
}
