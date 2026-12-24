"use client";

import { useEffect, useState } from "react";
import { Resources } from "./resources";
import { Discover } from "./discover";
import { ArrowRight, Clock3, Star } from "lucide-react";
import { SiteIcon } from "@/components/lumen/icons";
import { SearchSuggestField } from "@/components/lumen/search-suggest";
import { desktopSearchUrl } from "@/lib/desktop";
import { WebFrame } from "@/components/lumen/web-frame";
import { Button } from "@/components/ui/button";
import {
  ArchiveView,
  BoostsView,
  EaselsView,
  NotesView,
} from "@/components/lumen/library";
import {
  fetchWikiSummary,
  formatWhen,
  searchQueryOf,
  wikiTarget,
  type Boost,
  type Easel,
  type HistoryEntry,
  type NoteDoc,
  type Tab,
  type WikiSummary,
} from "@/lib/lumen";

export function NewTabView({
  deskName,
  intent,
  recent,
  bookmarks,
  onOpen,
  onSearch,
}: {
  deskName: string;
  intent: string;
  recent: HistoryEntry[];
  bookmarks: { id: string; url: string; title: string }[];
  onOpen: (url: string, title?: string) => void;
  onSearch: (query: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const [showRecent, setShowRecent] = useState(false);
  const items = showRecent ? recent.filter((entry, i) =>
    recent.findIndex(other => other.url === entry.url) === i) : bookmarks;

  return (
    <div className="start-page reading-page">
      <Discover onOpen={onOpen} />
      <div className="start-scroll">
        <div className="start-content">
          <p className="start-date">{now.toLocaleDateString(undefined, {
            weekday: "long", month: "long", day: "numeric",
          })}<span aria-hidden>·</span>{deskName}</p>
          <h1><span className="arc-mark" aria-hidden/>Open Arc</h1>
          <SearchSuggestField
            id="lumen-search"
            value={query}
            onChange={setQuery}
            onSubmit={onSearch}
            placeholder={`Search ${intent} or enter an address`}
            autoFocus
            className="start-search"
            inputClassName="h-9 w-full min-w-0 bg-transparent text-[16px] outline-none placeholder:text-[var(--muted-ink)]"
            trailing={<button type="submit" disabled={!query.trim()} aria-label="Go"><ArrowRight size={18} /></button>}
          />
          <div className="start-links">
            {items.slice(0, 4).map(item => (
              <button key={item.id} onClick={() => onOpen(item.url, item.title)} title={item.url}>
                <SiteIcon url={item.url} title={item.title}/><span className="truncate">{item.title}</span>
              </button>
            ))}
            {recent.length > 0 && (
              <button onClick={() => setShowRecent(value => !value)}>
                {showRecent ? <Star size={15}/> : <Clock3 size={15}/>}
                {showRecent ? "Favorites" : "Recent"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SearchView({
  url,
  onOpen,
}: {
  url: string;
  onOpen: (url: string, title?: string) => void;
}) {
  const query = searchQueryOf(url);

  useEffect(() => {
    if (!query) return;
    onOpen(desktopSearchUrl(query), `Search · ${query}`);
  }, [onOpen, query]);

  return (
    <div className="paper reading-page grid h-full place-items-center">
      <p className="paper-muted text-sm">Searching for {query || "that"}…</p>
    </div>
  );
}

export function WikiView({
  tab,
  onOpen,
  boostCss = "",
}: {
  tab: Tab;
  onOpen: (url: string, title?: string) => void;
  boostCss?: string;
}) {
  const target = wikiTarget(tab.url);
  const [summary, setSummary] = useState<WikiSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = wikiTarget(tab.url);
    if (!next) return;
    let cancelled = false;
    fetchWikiSummary(next)
      .then((result) => {
        if (!cancelled) setSummary(result);
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(
            reason instanceof Error
              ? reason.message
              : "This article could not be loaded.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tab.url, tab.reloadKey]);

  if (!target) return <FrameView tab={tab} />;

  return (
    <div className="paper reading-page h-full overflow-auto">
      <BoostStyle css={boostCss} />
      <article className="mx-auto w-full max-w-2xl px-5 py-8 sm:px-8">
        <p className="text-xs tracking-[0.14em] text-[#8a5a32] uppercase">
          Wikipedia reader
        </p>
        {error ? (
          <div className="mt-6">
            <h1 className="font-heading text-3xl">{tab.title}</h1>
            <p className="paper-muted mt-3 text-sm">{error}</p>
            <a
              className="mt-4 inline-flex text-sm text-[#8a5a32] underline"
              href={tab.url}
              target="_blank"
              rel="noreferrer"
            >
              Open the article
            </a>
          </div>
        ) : null}
        {!summary && !error ? (
          <p className="paper-muted mt-6 text-sm">Opening the article…</p>
        ) : null}
        {summary ? (
          <>
            <h1 className="font-heading mt-3 text-4xl leading-tight tracking-tight">
              {summary.title}
            </h1>
            {summary.description ? (
              <p className="paper-muted mt-2 text-sm">{summary.description}</p>
            ) : null}
            {summary.thumbnail ? (
              // Wikipedia thumbnails are remote and sized by the API.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={summary.thumbnail}
                alt=""
                className="mt-6 max-h-72 w-full rounded-2xl object-cover"
              />
            ) : null}
            <p className="mt-6 text-[17px] leading-8">{summary.extract}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              <a
                href={summary.url || tab.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center rounded-lg bg-[var(--ink)] px-3 text-sm text-[var(--surface)]"
              >
                Read the full article
              </a>
              <Button
                variant="outline"
                onClick={() =>
                  onOpen("https://en.wikipedia.org/wiki/Main_Page", "Wikipedia")
                }
              >
                Wikipedia home
              </Button>
            </div>
          </>
        ) : null}
      </article>
    </div>
  );
}

export function FrameView({ tab }: { tab: Tab }) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-black/6 bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)]">
        <p className="min-w-0 truncate">
          If this page stays blank, the site blocked embedding.
        </p>
        <a
          href={tab.url}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 rounded-full bg-[var(--ink)] px-2.5 py-1 text-white"
        >
          Open outside
        </a>
      </div>
      <iframe
        key={`${tab.id}-${tab.reloadKey}-${tab.url}`}
        title={tab.title}
        src={tab.url}
        className="page-frame min-h-0 w-full flex-1 border-0 bg-white"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}

export function BoostStyle({ css }: { css: string }) {
  if (!css) return null;
  return <style>{css}</style>;
}

export function LibraryView({
  title,
  empty,
  rows,
  onOpen,
}: {
  title: string;
  empty: string;
  rows: { id: string; title: string; url: string; meta: string }[];
  onOpen: (url: string, title?: string) => void;
}) {
  return (
    <div className="paper reading-page h-full overflow-auto">
      <div className="mx-auto w-full max-w-2xl px-5 py-8 sm:px-8">
        <h1 className="font-heading text-3xl tracking-tight">{title}</h1>
        {rows.length === 0 ? (
          <p className="paper-muted mt-4 text-sm">{empty}</p>
        ) : (
          <ul className="mt-6 space-y-1">
            {rows.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => onOpen(row.url, row.title)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-white/70"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <SiteIcon url={row.url} title={row.title} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">
                        {row.title}
                      </span>
                      <span className="paper-muted block truncate text-xs">
                        {row.url.startsWith("arc:") ? row.meta : row.url}
                      </span>
                    </span>
                  </span>
                  <span className="paper-muted ml-3 shrink-0 text-xs">
                    {row.meta}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function PageView({
  tab,
  deskName,
  intent,
  recent,
  bookmarks,
  history,
  archived = [],
  notes = [],
  easels = [],
  boosts = [],
  boostCss = "",
  archiveAfterHours = 12,
  partition = "persist:open-arc",
  guestHidden = false,
  onOpen,
  onSearch,
  onGuestNavigate,
  onGuestTitle,
  onGuestHistory,
  onRestore,
  onNotes,
  onEasels,
  onBoosts,
  onArchiveHours,
}: {
  tab: Tab;
  deskName: string;
  intent: string;
  recent: HistoryEntry[];
  bookmarks: { id: string; url: string; title: string }[];
  history: HistoryEntry[];
  archived?: Tab[];
  notes?: NoteDoc[];
  easels?: Easel[];
  boosts?: Boost[];
  boostCss?: string;
  archiveAfterHours?: number;
  partition?: string;
  guestHidden?: boolean;
  onOpen: (url: string, title?: string) => void;
  onSearch: (query: string) => void;
  onGuestNavigate?: (url: string) => void;
  onGuestTitle?: (title: string) => void;
  onGuestHistory?: (state: { back: boolean; forward: boolean }) => void;
  onRestore?: (tabId: string) => void;
  onNotes?: (notes: NoteDoc[]) => void;
  onEasels?: (easels: Easel[]) => void;
  onBoosts?: (boosts: Boost[]) => void;
  onArchiveHours?: (hours: number) => void;
}) {
  if (tab.url === "arc:new") {
    return (
      <NewTabView
        deskName={deskName}
        intent={intent}
        recent={recent}
        bookmarks={bookmarks}
        onOpen={onOpen}
        onSearch={onSearch}
      />
    );
  }
  if (tab.url.startsWith("arc:search?")) {
    return <SearchView key={tab.url} url={tab.url} onOpen={onOpen} />;
  }
  if (tab.url === "arc:resources") return <Resources onOpen={onOpen} />;
  if (tab.url === "arc:history") {
    return (
      <LibraryView
        title="History"
        empty="Pages you visit will show up here."
        rows={history.map((entry) => ({
          id: entry.id,
          title: entry.title,
          url: entry.url,
          meta: formatWhen(entry.visitedAt),
        }))}
        onOpen={onOpen}
      />
    );
  }
  if (tab.url === "arc:archive") {
    return (
      <ArchiveView
        tabs={archived}
        archiveAfterHours={archiveAfterHours}
        onRestore={onRestore ?? (() => {})}
        onOpen={onOpen}
        onArchiveHours={onArchiveHours}
      />
    );
  }
  if (tab.url === "arc:notes") {
    return <NotesView notes={notes} onChange={onNotes ?? (() => {})} />;
  }
  if (tab.url === "arc:easels") {
    return <EaselsView easels={easels} onChange={onEasels ?? (() => {})} />;
  }
  if (tab.url === "arc:boosts") {
    return <BoostsView boosts={boosts} onChange={onBoosts ?? (() => {})} />;
  }
  if (tab.url === "arc:library") {
    return (
      <LibraryView
        title="Library"
        empty="Archive, Notes, Easels, and Boosts are in the sidebar."
        rows={[
          { id: "archive", title: "Archive", url: "arc:archive",           meta: "Today tabs" },
          { id: "notes", title: "Notes", url: "arc:notes", meta: "Writing" },
          { id: "easels", title: "Jam board", url: "arc:easels", meta: "Sketch and stickies" },
          { id: "boosts", title: "Boosts", url: "arc:boosts", meta: "Site styles" },
          { id: "resources", title: "UI resources", url: "arc:resources", meta: "Design and AI" },
          { id: "history", title: "History", url: "arc:history", meta: "Visited" },
        ]}
        onOpen={onOpen}
      />
    );
  }
  if (/^https?:\/\//.test(tab.url)) {
    return (
      <WebFrame
        tabId={tab.id}
        url={tab.url}
        partition={partition}
        boostCss={boostCss}
        hidden={guestHidden}
        onNavigate={(url) => onGuestNavigate?.(url)}
        onTitle={(title) => onGuestTitle?.(title)}
        onHistory={(state) => onGuestHistory?.(state)}
      />
    );
  }
  return (
    <div className="grid h-full place-items-center bg-white px-6 text-center text-sm text-black/60">
      This address cannot be opened.
    </div>
  );
}
