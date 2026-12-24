export type TabKind = "favorite" | "pinned" | "today" | "archived";

export type Appearance = "light" | "dark" | "auto";
export type UiFont = "geist" | "serif" | "literata" | "plex" | "system";
export type PageFont = "match" | UiFont;

export type Space = {
  id: string;
  name: string;
  icon: string;
  tint: string;
  colors: string[];
  intensity: number;
  grain: number;
};

export type Folder = {
  id: string;
  spaceId: string;
  name: string;
};

export type Tab = {
  id: string;
  spaceId: string;
  folderId: string | null;
  kind: TabKind;
  url: string;
  title: string;
  note: string;
  history: string[];
  historyIndex: number;
  reloadKey: number;
  lastActiveAt: number;
};

export type HistoryEntry = {
  id: string;
  url: string;
  title: string;
  visitedAt: number;
};

export type NoteDoc = {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
};

export type EaselCard = {
  id: string;
  text: string;
  x: number;
  y: number;
  color?: string;
};

export type JamStroke = {
  id: string;
  color: string;
  width: number;
  points: { x: number; y: number }[];
};

export type Easel = {
  id: string;
  title: string;
  cards: EaselCard[];
  strokes?: JamStroke[];
};

export type Boost = {
  id: string;
  host: string;
  name: string;
  css: string;
  enabled: boolean;
};

export type Profile = {
  id: string;
  name: string;
};

export type BrowserState = {
  spaces: Space[];
  folders: Folder[];
  tabs: Tab[];
  activeSpaceId: string;
  activeTabId: string;
  splitTabIds: string[];
  splitAxis: "row" | "column";
  focusedTabId: string;
  history: HistoryEntry[];
  closed: Tab[];
  notes: NoteDoc[];
  easels: Easel[];
  boosts: Boost[];
  sidebarOpen: boolean;
  archiveAfterHours: number;
  appearance: Appearance;
  uiFont: UiFont;
  pageFont: PageFont;
  pageFontSize: number;
  searchEngine: "Google" | "DuckDuckGo" | "Bing";
  onlineSuggestions: boolean;
  wallpaper: number;
  hideToolbar: boolean;
};

export const UI_FONTS: { id: UiFont; label: string }[] = [
  { id: "geist", label: "Geist" },
  { id: "plex", label: "IBM Plex Sans" },
  { id: "literata", label: "Literata" },
  { id: "serif", label: "Source Serif" },
  { id: "system", label: "System" },
];

export const PAGE_SIZES = [90, 100, 110, 125, 150];

export const THEME_PRESETS: { name: string; colors: string[] }[] = [
  { name: "Sunset", colors: ["#ff9a4d", "#c46ad4", "#2a62e0"] },
  { name: "Sky", colors: ["#c5daf0", "#8eb6e0"] },
  { name: "Butter", colors: ["#f0e3a0", "#e2c56a"] },
  { name: "Mint", colors: ["#b7e0c4", "#7fbf98"] },
  { name: "Rose", colors: ["#f0c3cc", "#e39aaa"] },
  { name: "Lilac", colors: ["#cfc8f2", "#9d94d6"] },
  { name: "Ink", colors: ["#4d5d78", "#243044"] },
  { name: "Ember", colors: ["#ef8a4c", "#8d3d4a"] },
];

export const DEFAULT_APPEARANCE: Appearance = "light";
export const DEFAULT_UI_FONT: UiFont = "geist";
export const DEFAULT_PAGE_FONT: PageFont = "match";
export const DEFAULT_PAGE_SIZE = 100;

export const NEW_TAB = "arc:new";
export const PROFILES_KEY = "open-arc.profiles";
export const ACTIVE_PROFILE_KEY = "open-arc.activeProfile";
export const LEGACY_KEY = "lumen.browser.v1";

const SPACE_TINTS = ["#c5daf0", "#f0e3a0", "#b7e0c4", "#f0c3cc", "#cfc8f2"];
const LEGACY_TINTS: Record<string, string> = {
  "#f0b27a": "#c5daf0",
  "#8fbf9f": "#b7e0c4",
  "#8aa4c8": "#f0e3a0",
  "#e39aaa": "#f0c3cc",
  "#d4c48a": "#cfc8f2",
};
const SPACE_ICONS = ["⌂", "◈", "☾", "✦", "◎"];

export function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

export function createTab(
  spaceId: string,
  url = NEW_TAB,
  title = "New tab",
  kind: TabKind = "today",
): Tab {
  return {
    id: uid("tab"),
    spaceId,
    folderId: null,
    kind,
    url,
    title,
    note: "",
    history: [url],
    historyIndex: 0,
    reloadKey: 0,
    lastActiveAt: Date.now(),
  };
}

export function seedState(): BrowserState {
  const home = uid("space");
  const work = uid("space");
  const evening = uid("space");
  const homeTab = createTab(home);
  const favorite = createTab(
    home,
    "https://en.wikipedia.org/wiki/Main_Page",
    "Wikipedia",
    "favorite",
  );
  const favoriteSite = createTab(
    home,
    "https://github.com/",
    "GitHub",
    "favorite",
  );

  return {
    spaces: [
      spaceLook(home, "Home", "⌂", ["#ff9a4d", "#c46ad4", "#2a62e0"], 1, 0.18),
      spaceLook(work, "Work", "◈", ["#f0e3a0", "#e2c56a"], 0.82, 0.1),
      spaceLook(evening, "Evening", "☾", ["#6d74d6", "#2c3278"], 0.9, 0.14),
    ],
    folders: [],
    tabs: [homeTab, favorite, favoriteSite, createTab(work), createTab(evening)],
    activeSpaceId: home,
    activeTabId: homeTab.id,
    splitTabIds: [],
    splitAxis: "row",
    focusedTabId: homeTab.id,
    history: [],
    closed: [],
    notes: [
      {
        id: uid("note"),
        title: "Welcome",
        body: "Notes live in the Library, next to Easels, Boosts, and the Archive.",
        updatedAt: Date.now(),
      },
    ],
    easels: [
      {
        id: uid("easel"),
        title: "Ideas",
        cards: [
          { id: uid("card"), text: "Drop a thought here.", x: 28, y: 72, color: "#ffe08a" },
          { id: uid("card"), text: "Drag cards to arrange them.", x: 220, y: 150, color: "#ffd0dc" },
        ],
        strokes: [],
      },
    ],
    boosts: [],
    sidebarOpen: true,
    archiveAfterHours: 12,
    appearance: DEFAULT_APPEARANCE,
    uiFont: DEFAULT_UI_FONT,
    pageFont: DEFAULT_PAGE_FONT,
    pageFontSize: DEFAULT_PAGE_SIZE,
    searchEngine: "Google",
    onlineSuggestions: false,
    wallpaper: 0,
    hideToolbar: false,
  };
}

function spaceLook(
  id: string,
  name: string,
  icon: string,
  colors: string[],
  intensity: number,
  grain: number,
): Space {
  return { id, name, icon, tint: colors[0], colors, intensity, grain };
}

export function listProfiles(): Profile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) {
      const profiles = [{ id: "personal", name: "Personal" }];
      localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
      return profiles;
    }
    const parsed = JSON.parse(raw) as Profile[];
    return parsed.length ? parsed : [{ id: "personal", name: "Personal" }];
  } catch {
    return [{ id: "personal", name: "Personal" }];
  }
}

export function activeProfileId() {
  return localStorage.getItem(ACTIVE_PROFILE_KEY) || "personal";
}

function storageKey(profileId = activeProfileId()) {
  return `open-arc.v1.${profileId}`;
}

function migrateLegacy(): BrowserState | null {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    const legacy = JSON.parse(raw) as {
      desks?: { id: string; name: string; tint: string }[];
      tabs?: {
        id: string;
        deskId: string;
        url: string;
        title: string;
        pinned?: boolean;
        later?: boolean;
        note?: string;
        history?: string[];
        historyIndex?: number;
        reloadKey?: number;
        lastActiveAt?: number;
      }[];
      activeDeskId?: string;
      activeTabId?: string;
      history?: HistoryEntry[];
      closed?: unknown[];
      sidebarOpen?: boolean;
    };
    if (!legacy.desks?.length || !legacy.tabs?.length) return null;
    const spaces = legacy.desks.map((desk, index) => {
      const tint = desk.tint || SPACE_TINTS[index % SPACE_TINTS.length];
      return {
        id: desk.id,
        name: desk.name,
        icon: SPACE_ICONS[index % SPACE_ICONS.length],
        tint,
        colors: [tint],
        intensity: 0.86,
        grain: 0.12,
      };
    });
    const tabs: Tab[] = legacy.tabs.map((tab) => ({
      id: tab.id,
      spaceId: tab.deskId,
      folderId: null,
      kind: tab.later ? "archived" : tab.pinned ? "pinned" : "today",
      url: tab.url.replace(/^lumen:/, "arc:"),
      title: tab.title,
      note: tab.note ?? "",
      history: (tab.history ?? [tab.url]).map((url) => url.replace(/^lumen:/, "arc:")),
      historyIndex: tab.historyIndex ?? 0,
      reloadKey: tab.reloadKey ?? 0,
      lastActiveAt: tab.lastActiveAt ?? Date.now(),
    }));
    const seeded = seedState();
    return {
      ...seeded,
      spaces,
      tabs,
      activeSpaceId: legacy.activeDeskId ?? spaces[0].id,
      activeTabId: legacy.activeTabId ?? tabs[0].id,
      focusedTabId: legacy.activeTabId ?? tabs[0].id,
      history: (legacy.history ?? []).map((entry) => ({
        ...entry,
        url: entry.url.replace(/^lumen:/, "arc:"),
      })),
      sidebarOpen: legacy.sidebarOpen ?? true,
    };
  } catch {
    return null;
  }
}

function normalize(parsed: BrowserState): BrowserState {
  const seeded = seedState();
  if (!parsed?.spaces?.length || !parsed?.tabs?.length) return seeded;
  const spaces = parsed.spaces.map((space) => normalizeSpace(space));
  const spaceIds = new Set(spaces.map((space) => space.id));
  const tabs = parsed.tabs.filter((tab) => spaceIds.has(tab.spaceId));
  if (!tabs.length) return seeded;
  const activeSpaceId = spaceIds.has(parsed.activeSpaceId)
    ? parsed.activeSpaceId
    : parsed.spaces[0].id;
  const live = tabs.filter(
    (tab) => tab.spaceId === activeSpaceId && tab.kind !== "archived",
  );
  if (!live.length) {
    const replacement = createTab(activeSpaceId);
    tabs.push(replacement);
    live.push(replacement);
  }
  const activeTabId = live.some((tab) => tab.id === parsed.activeTabId)
    ? parsed.activeTabId
    : (live.find((tab) => tab.kind === "today")?.id ??
      live[0]?.id ??
      tabs[0].id);
  const splitTabIds = [...new Set(parsed.splitTabIds ?? [])].filter(id =>
    id !== activeTabId && live.some(tab => tab.id === id)).slice(0, 3);
  return {
    ...seeded,
    ...parsed,
    spaces,
    folders: parsed.folders ?? [],
    tabs,
    activeSpaceId,
    activeTabId,
    splitTabIds,
    focusedTabId: splitTabIds.includes(parsed.focusedTabId) ? parsed.focusedTabId : activeTabId,
    searchEngine: parsed.searchEngine === "DuckDuckGo" || parsed.searchEngine === "Bing" ? parsed.searchEngine : "Google",
    onlineSuggestions: parsed.onlineSuggestions === true,
    wallpaper: [0,1,2].includes(parsed.wallpaper) ? parsed.wallpaper : 0,
    hideToolbar: parsed.hideToolbar === true,
    history: parsed.history ?? [],
    closed: parsed.closed ?? [],
    notes: parsed.notes ?? [],
    easels: (parsed.easels ?? []).map((easel) => ({
      ...easel,
      strokes: easel.strokes ?? [],
    })),
    splitAxis: parsed.splitAxis === "column" ? "column" : "row",
    boosts: parsed.boosts ?? [],
    archiveAfterHours:
      typeof parsed.archiveAfterHours === "number" ? parsed.archiveAfterHours : 12,
    appearance: isAppearance(parsed.appearance) ? parsed.appearance : DEFAULT_APPEARANCE,
    uiFont: isUiFont(parsed.uiFont) ? parsed.uiFont : DEFAULT_UI_FONT,
    pageFont: isPageFont(parsed.pageFont) ? parsed.pageFont : DEFAULT_PAGE_FONT,
    pageFontSize: PAGE_SIZES.includes(parsed.pageFontSize) ? parsed.pageFontSize : DEFAULT_PAGE_SIZE,
  };
}

function isAppearance(value: unknown): value is Appearance {
  return value === "light" || value === "dark" || value === "auto";
}

function isUiFont(value: unknown): value is UiFont {
  return UI_FONTS.some((font) => font.id === value);
}

function isPageFont(value: unknown): value is PageFont {
  return value === "match" || isUiFont(value);
}

function clampUnit(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : fallback;
}

function normalizeSpace(space: Space): Space {
  const tint = LEGACY_TINTS[space.tint] ?? space.tint ?? SPACE_TINTS[0];
  const colors = (Array.isArray(space.colors) ? space.colors : [])
    .filter((color) => typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color))
    .slice(0, 3);
  const next = colors.length ? colors : [tint];
  return {
    ...space,
    tint: next[0],
    colors: next,
    intensity: clampUnit(space.intensity, 0.86),
    grain: clampUnit(space.grain, 0.12),
  };
}

export function mixHex(color: string, toward: string, amount: number) {
  const parse = (hex: string) => {
    const value = hex.replace("#", "");
    return [0, 2, 4].map((index) => Number.parseInt(value.slice(index, index + 2), 16));
  };
  const from = parse(color);
  const to = parse(toward);
  const mixed = from.map((channel, index) =>
    Math.round(channel + (to[index] - channel) * amount),
  );
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

export function themeStops(space: Space, dark: boolean) {
  const toward = dark ? "#14161c" : "#ffffff";
  const amount = (1 - space.intensity) * (dark ? 0.55 : 0.72);
  const colors = space.colors.map((color) => mixHex(color, toward, amount));
  while (colors.length < 3) colors.push(colors[colors.length - 1]);
  return colors.slice(0, 3);
}

export function fontStack(font: UiFont | PageFont) {
  if (font === "plex") return "var(--font-plex), ui-sans-serif, sans-serif";
  if (font === "literata") return "var(--font-literata), ui-serif, Georgia, serif";
  if (font === "serif") return "var(--font-serif), ui-serif, Georgia, serif";
  if (font === "system") return "ui-sans-serif, system-ui, sans-serif";
  if (font === "match") return "inherit";
  return "var(--font-geist-sans), ui-sans-serif, sans-serif";
}

let memory: BrowserState | null = null;
const listeners = new Set<() => void>();

let storageBound = false;

export function subscribeBrowser(listener: () => void) {
  listeners.add(listener);
  if (!storageBound && typeof window !== "undefined") {
    storageBound = true;
    window.addEventListener("storage", (event) => {
      if (!event.key) return;
      if (event.key === storageKey() || event.key === ACTIVE_PROFILE_KEY) {
        memory = null;
        emit();
      }
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function getBrowserSnapshot(): BrowserState | null {
  if (typeof window === "undefined") return null;
  if (!memory) {
    memory = archiveStale(loadState());
    saveState(memory);
  }
  return memory;
}

export function getServerBrowserSnapshot(): null {
  return null;
}

let saveTimer: number | null = null;
let flushBound = false;

function flushSave() {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (memory) saveState(memory);
}

function scheduleSave() {
  if (typeof window === "undefined") return;
  if (!flushBound) {
    flushBound = true;
    window.addEventListener("pagehide", flushSave);
    window.addEventListener("beforeunload", flushSave);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushSave();
    });
  }
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    if (memory) saveState(memory);
  }, 160);
}

export function writeBrowserState(
  recipe: (current: BrowserState) => BrowserState,
) {
  const current = getBrowserSnapshot();
  if (!current) return;
  const next = recipe(current);
  if (next === current) return;
  memory = repairSelection(next);
  scheduleSave();
  emit();
}

export function repairSelection(state: BrowserState): BrowserState {
  const live = liveTabs(state, state.activeSpaceId);
  const usable = (id: string) => live.some(tab => tab.id === id);
  let active = live.find(tab => tab.id === state.activeTabId);
  if (!active) {
    active = live.find(tab => tab.id === state.focusedTabId)
      ?? live.find(tab => state.splitTabIds.includes(tab.id))
      ?? live.find(tab => tab.kind !== "favorite");
  }
  if (!active) {
    active = createTab(state.activeSpaceId);
    state = { ...state, tabs: [...state.tabs, active] };
  }
  const activeTabId = active.id;
  const splitTabIds = [...new Set(state.splitTabIds)].filter(id => id !== activeTabId && usable(id)).slice(0, 3);
  const focusedTabId = splitTabIds.includes(state.focusedTabId) ? state.focusedTabId : activeTabId;
  return { ...state, activeTabId, splitTabIds, focusedTabId };
}

export function switchProfile(profileId: string) {
  flushSave();
  localStorage.setItem(ACTIVE_PROFILE_KEY, profileId);
  memory = null;
  emit();
}

export function addProfile(name: string) {
  const profiles = listProfiles();
  const profile = { id: uid("profile"), name };
  localStorage.setItem(PROFILES_KEY, JSON.stringify([...profiles, profile]));
  switchProfile(profile.id);
}

function readState(raw: string | null): BrowserState | null {
  if (!raw) return null;
  try {
    return normalize(JSON.parse(raw) as BrowserState);
  } catch {
    return null;
  }
}

export function loadState(): BrowserState {
  const primary = readState(localStorage.getItem(storageKey()));
  if (primary) return primary;
  const backup = readState(localStorage.getItem(`${storageKey()}.bak`));
  if (backup) return backup;
  if (activeProfileId() === "personal") {
    const migrated = migrateLegacy();
    if (migrated) return normalize(migrated);
  }
  return seedState();
}

export function saveState(state: BrowserState) {
  const snapshot: BrowserState = {
    ...state,
    history: state.history.slice(0, 200),
    closed: state.closed.slice(0, 20),
  };
  const key = storageKey();
  try {
    const previous = localStorage.getItem(key);
    const encoded = JSON.stringify(snapshot);
    if (previous === encoded) return;
    try {
      localStorage.setItem(key, encoded);
    } catch {
      localStorage.removeItem(key + ".bak");
      localStorage.setItem(key, encoded);
    }
    if (previous && readState(previous)) {
      try { localStorage.setItem(key + ".bak", previous); } catch { /* Primary has priority. */ }
    }
  } catch {
    window.dispatchEvent(new Event("open-arc-save-failed"));
  }
}

export function archiveStale(state: BrowserState, now = Date.now()): BrowserState {
  if (state.archiveAfterHours <= 0) return state;
  const limit = state.archiveAfterHours * 60 * 60 * 1000;
  const protectedIds = new Set([
    state.activeTabId,
    state.focusedTabId,
    ...state.splitTabIds,
  ]);
  let changed = false;
  const tabs = state.tabs.map((tab) => {
    if (tab.kind !== "today" || protectedIds.has(tab.id)) return tab;
    if (now - tab.lastActiveAt < limit) return tab;
    changed = true;
    return { ...tab, kind: "archived" as const };
  });
  return changed ? { ...state, tabs } : state;
}

export function isInternal(url: string) {
  return url.startsWith("arc:");
}

export function samePage(left: string, right: string) {
  try {
    const a = new URL(left);
    const b = new URL(right);
    return (
      a.hostname.replace(/^www\./, "") === b.hostname.replace(/^www\./, "") &&
      a.protocol === b.protocol && a.port === b.port && a.hash === b.hash &&
      a.pathname === b.pathname &&
      a.search === b.search
    );
  } catch {
    return left === right;
  }
}

export function isWebUrl(url: string) {
  try {
    const parsed = new URL(url);
    return !parsed.username && !parsed.password && (parsed.protocol === "http:" || parsed.protocol === "https:");
  } catch {
    return false;
  }
}

export function hostOf(url: string) {
  if (url.startsWith("arc:search")) return "Search";
  if (url === NEW_TAB || url.startsWith("arc:")) return "Open Arc";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function displayUrl(url: string) {
  if (url === NEW_TAB) return "";
  if (url.startsWith("arc:search?")) {
    const query = new URLSearchParams(url.slice("arc:search?".length)).get("q");
    return query ?? "";
  }
  if (url.startsWith("arc:")) {
    return titleForUrl(url);
  }
  return url;
}

export function titleForUrl(url: string) {
  if (url === NEW_TAB) return "New tab";
  if (url.startsWith("arc:search?")) {
    const query = new URLSearchParams(url.slice("arc:search?".length)).get("q");
    return query ? `Search · ${query}` : "Search";
  }
  if (url === "arc:resources") return "UI resources";
  if (url === "arc:history") return "History";
  if (url === "arc:archive") return "Archive";
  if (url === "arc:notes") return "Notes";
  if (url === "arc:easels") return "Jam board";
  if (url === "arc:boosts") return "Boosts";
  if (url === "arc:library") return "Library";
  return hostOf(url);
}

export function looksLikeUrl(value: string) {
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(value)) return true;
  if (/\s/.test(value)) return false;
  return /^(localhost|\[[a-f\d:]+\]|[\p{L}\d_-]+(?:\.[\p{L}\d_-]+)+)(?::\d+)?(?:[/?#]|$)/iu.test(value);
}

const INTERNAL = new Set([
  NEW_TAB,
  "arc:history",
  "arc:archive",
  "arc:notes",
  "arc:easels",
  "arc:boosts",
  "arc:library",
  "arc:resources",
]);

export function resolveInput(raw: string): { url: string; title: string } | null {
  const value = raw.trim();
  if (!value) return null;

  if (value.startsWith("arc:")) {
    if (INTERNAL.has(value) || value.startsWith("arc:search?")) {
      return { url: value, title: titleForUrl(value) };
    }
    return null;
  }

  const wiki = value.match(/^wiki\s+(.+)$/i);
  if (wiki) {
    const url = `arc:search?q=${encodeURIComponent(wiki[1])}`;
    return { url, title: titleForUrl(url) };
  }

  if (looksLikeUrl(value)) {
    const local = /^(localhost|127(?:\.\d+){3}|\[::1\])(?=[:/?#]|$)/i.test(value);
    const hostPort = /^[\w.-]+\.([\w-]+):\d+(?:[/?#]|$)/.test(value);
    const withProtocol = local ? "http://" + value :
      !hostPort && /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(value) ? value : "https://" + value;
    try {
      const parsed = new URL(withProtocol);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
      if (parsed.username || parsed.password) return null;
      return { url: parsed.toString(), title: hostOf(parsed.toString()) };
    } catch {
      return null;
    }
  }

  const url = `arc:search?q=${encodeURIComponent(value)}`;
  return { url, title: titleForUrl(url) };
}

export function searchQueryOf(url: string) {
  if (!url.startsWith("arc:search?")) return "";
  return new URLSearchParams(url.slice("arc:search?".length)).get("q") ?? "";
}

export type WikiTarget = { lang: string; title: string };

export function wikiTarget(url: string): WikiTarget | null {
  try {
    const parsed = new URL(url);
    const match = parsed.hostname.match(/^([a-z]{2,3})\.wikipedia\.org$/i);
    if (!match) return null;
    if (!parsed.pathname.startsWith("/wiki/")) return null;
    const title = decodeURIComponent(parsed.pathname.slice("/wiki/".length));
    if (!title || title.includes(":")) return null;
    return { lang: match[1].toLowerCase(), title };
  } catch {
    return null;
  }
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function formatWhen(timestamp: number) {
  const delta = Date.now() - timestamp;
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (delta < minute) return "Just now";
  if (delta < hour) return `${Math.floor(delta / minute)}m ago`;
  if (delta < day) return `${Math.floor(delta / hour)}h ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function nextSpaceLook(count: number) {
  const preset = THEME_PRESETS[(count + 1) % THEME_PRESETS.length];
  return {
    tint: preset.colors[0],
    colors: preset.colors,
    intensity: 0.86,
    grain: 0.12,
    icon: SPACE_ICONS[count % SPACE_ICONS.length],
  };
}

export function safeBoostCss(css: string) {
  return css.replace(/<\/style/gi, "").replace(/@import/gi, "");
}

export function boostForUrl(boosts: Boost[], url: string) {
  if (!isWebUrl(url)) return "";
  const host = hostOf(url);
  return boosts
    .filter((boost) => {
      const domain = boost.host.trim().toLowerCase().replace(/^www\./, "");
      return boost.enabled && domain && (host === domain || host.endsWith("." + domain));
    })
    .map((boost) => safeBoostCss(boost.css))
    .join("\n");
}

export type WikiSummary = {
  title: string;
  description: string;
  extract: string;
  url: string;
  thumbnail?: string;
};

export async function fetchWikiSummary(
  target: WikiTarget,
): Promise<WikiSummary> {
  const endpoint = `https://${target.lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(target.title)}`;
  const response = await fetch(endpoint);
  if (!response.ok) throw new Error("This article could not be loaded.");
  const data = (await response.json()) as {
    title?: string;
    description?: string;
    extract?: string;
    content_urls?: { desktop?: { page?: string } };
    thumbnail?: { source?: string };
  };
  return {
    title: data.title || target.title,
    description: data.description || "",
    extract: data.extract || "",
    url: data.content_urls?.desktop?.page || "",
    thumbnail: data.thumbnail?.source,
  };
}

export function tabsInSpace(state: BrowserState, spaceId: string, kind: TabKind) {
  return state.tabs.filter((tab) => tab.spaceId === spaceId && tab.kind === kind);
}

export function tabById(state: BrowserState, id: string | null) {
  if (!id) return null;
  return state.tabs.find((tab) => tab.id === id) ?? null;
}

export function liveTabs(state: BrowserState, spaceId: string) {
  return state.tabs.filter(
    (tab) => tab.spaceId === spaceId && tab.kind !== "archived",
  );
}
