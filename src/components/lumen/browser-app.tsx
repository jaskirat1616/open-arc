"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Camera,
  Columns2, PanelTopClose, PanelTopOpen,
  Menu,
  ChevronDown, Star, Settings2, Pin,
  MoreHorizontal,
  PanelLeft,
  RotateCw,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { CaptureDialog } from "@/components/lumen/capture-dialog";
import { FindBar } from "@/components/lumen/find-bar";
import { ActionIcon, FolderIcon, SiteIcon, SpaceIcon } from "@/components/lumen/icons";
import { ThemeDialog } from "@/components/lumen/theme-dialog";
import {
  PortalSuggestionMenu,
  suggestionFromKey,
  useGoogleSuggestions,
} from "@/components/lumen/search-suggest";
import { PageView } from "@/components/lumen/views";
import { controlWebFrame, webFrameContentsId } from "@/components/lumen/web-frame";
import { desktopSearchUrl, isDesktopBrowser } from "@/lib/desktop";
import {
  NEW_TAB,
  activeProfileId,
  addProfile,
  archiveStale,
  boostForUrl,
  createTab,
  displayUrl,
  fontStack,
  getBrowserSnapshot,
  getServerBrowserSnapshot,
  hostOf,
  isWebUrl,
  samePage,
  listProfiles,
  themeStops,
  liveTabs,
  nextSpaceLook,
  resolveInput,
  searchQueryOf,
  subscribeBrowser,
  switchProfile,
  tabById,
  tabsInSpace,
  titleForUrl,
  uid,
  writeBrowserState,
  type BrowserState,
  type Tab,
  type TabKind,
} from "@/lib/lumen";
import { isApplePlatform, shortcutLabel } from "@/lib/platform";
import { cn } from "@/lib/utils";

type PaletteItem = { id: string; label: string; hint: string; run: () => void };

function pushHistory(state: BrowserState, tab: Tab): BrowserState {
  if (!isWebUrl(tab.url) && !tab.url.startsWith("arc:search?")) return state;
  return {
    ...state,
    history: [
      { id: uid("hist"), url: tab.url, title: tab.title, visitedAt: Date.now() },
      ...state.history,
    ].slice(0, 200),
  };
}

function navigateTab(
  state: BrowserState,
  tabId: string,
  url: string,
  title?: string,
): BrowserState {
  const tabs = state.tabs.map((tab) => {
    if (tab.id !== tabId) return tab;
    const history = tab.history.slice(0, tab.historyIndex + 1);
    history.push(url);
    return {
      ...tab,
      url,
      title: title || titleForUrl(url),
      kind: tab.kind === "archived" ? "today" : tab.kind,
      history,
      historyIndex: history.length - 1,
      lastActiveAt: Date.now(),
    };
  });
  const tab = tabs.find((item) => item.id === tabId);
  const next = { ...state, tabs, focusedTabId: tabId };
  return tab ? pushHistory(next, tab) : next;
}

function ensureSpace(state: BrowserState, spaceId: string): BrowserState {
  const live = liveTabs(state, spaceId).filter((tab) => tab.kind !== "favorite");
  const preferred =
    live.find((tab) => tab.id === state.activeTabId) ??
    live.sort((a, b) => b.lastActiveAt - a.lastActiveAt)[0];
  if (preferred) {
    return {
      ...state,
      activeSpaceId: spaceId,
      activeTabId: preferred.id,
      focusedTabId: preferred.id,
      splitTabIds: [],
    };
  }
  const tab = createTab(spaceId);
  return {
    ...state,
    tabs: [...state.tabs, tab],
    activeSpaceId: spaceId,
    activeTabId: tab.id,
    focusedTabId: tab.id,
    splitTabIds: [],
  };
}

function pageProps(state: BrowserState, spaceName: string) {
  return {
    deskName: spaceName,
    intent: state.searchEngine,
    recent: state.history,
    bookmarks: state.tabs
      .filter((tab) => tab.kind === "favorite" && tab.spaceId === state.activeSpaceId)
      .map((tab) => ({
        id: tab.id,
        url: tab.url,
        title: tab.title,
      })),
    history: state.history,
    archived: state.tabs
      .filter((tab) => tab.kind === "archived")
      .sort((a, b) => b.lastActiveAt - a.lastActiveAt),
    notes: state.notes,
    easels: state.easels,
    boosts: state.boosts,
  };
}

export function BrowserApp() {
  const state = useSyncExternalStore(
    subscribeBrowser,
    getBrowserSnapshot,
    getServerBrowserSnapshot,
  );
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [spaceDialog, setSpaceDialog] = useState(false);
  const [spaceName, setSpaceName] = useState("");
  const [renameTabId, setRenameTabId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const focusMode = state?.hideToolbar ?? false;
  function toggleToolbar() {
    writeBrowserState(current => ({ ...current, hideToolbar: !current.hideToolbar }));
    setChromePeek(false);
  }
  const [chromePeek, setChromePeek] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [findActive, setFindActive] = useState(0);
  const [findMatches, setFindMatches] = useState(0);
  const [compactLayout, setCompactLayout] = useState(false);
  const [nameDialog, setNameDialog] = useState<"folder" | "profile" | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [settings, setSettings] = useState(false);
  const [mounted, setMounted] = useState<string[]>([]);
  const chromeTimer = useRef<number | null>(null);
  const [addressDraft, setAddressDraft] = useState<string | null>(null);
  const [addressEditing, setAddressEditing] = useState(false);
  const [addressSuggestIndex, setAddressSuggestIndex] = useState(-1);
  const [addressHover, setAddressHover] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [littleArc, setLittleArc] = useState(false);
  const [littleUrl, setLittleUrl] = useState(NEW_TAB);
  const [littleTitle, setLittleTitle] = useState("Little Arc");
  const [littleQuery, setLittleQuery] = useState("");
  const [littleSuggestIndex, setLittleSuggestIndex] = useState(-1);
  const [peek, setPeek] = useState<{ url: string; title: string } | null>(null);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [guestHistory, setGuestHistory] = useState<Record<string, { back: boolean; forward: boolean }>>({});
  const guestMove = useRef(new Map<string, "back" | "forward">());
  const desktopReady = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const desktop = useSyncExternalStore(
    () => () => {},
    isDesktopBrowser,
    () => false,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [undoState, setUndoState] = useState<BrowserState | null>(null);
  const profiles = state ? listProfiles() : [];
  const addressRef = useRef<HTMLInputElement>(null);
  const addressFormRef = useRef<HTMLFormElement>(null);
  const littleFormRef = useRef<HTMLFormElement>(null);
  const paletteRef = useRef<HTMLInputElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLElement | null>(null);
  const apple = useSyncExternalStore(
    () => () => {},
    isApplePlatform,
    () => false,
  );
  const systemDark = useSyncExternalStore(
    (onStoreChange) => {
      const media = window.matchMedia("(prefers-color-scheme: dark)");
      media.addEventListener("change", onStoreChange);
      return () => media.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
    () => false,
  );

  const space = state?.spaces.find((item) => item.id === state.activeSpaceId);
  const activeTab = state ? tabById(state, state.activeTabId) : null;
  const focused = state ? tabById(state, state.focusedTabId) ?? activeTab : null;
  const visibleIds = state ? [state.activeTabId, ...state.splitTabIds] : [];
  const retained = state?.tabs.filter(tab => tab.kind !== "archived" && isWebUrl(tab.url) &&
    (mounted.includes(tab.id) || visibleIds.includes(tab.id))).map(tab => tab.id) ?? [];
  if (mounted.join(",") !== retained.join(",")) setMounted(retained);

  const address = addressDraft ?? (focused ? displayUrl(focused.url) : "");
  const addressSuggestions = useGoogleSuggestions(address, addressEditing);
  const paletteSuggestQuery = paletteOpen ? paletteQuery : "";
  const livePaletteSuggestions = useGoogleSuggestions(paletteSuggestQuery, paletteOpen);
  const littleSuggestions = useGoogleSuggestions(littleQuery, littleArc);
  const keyRef = useRef({
    state,
    focused,
    peek,
    littleArc,
    paletteOpen,
    shortcutsOpen,
    focusMode,
    overviewOpen,
    mobileNav,
    findOpen,
  });
  const actionRef = useRef({
    closeTab: (() => {}) as (tabId: string) => void,
    setKind: (() => {}) as (tabId: string, kind: TabKind) => void,
    openPalette: (() => {}) as (seed?: string) => void,
    openCapture: (() => {}) as () => void,
  });

  function traverse(tab: Tab, direction: "back" | "forward") {
    if (controlWebFrame(tab.id, direction)) {
      guestMove.current.set(tab.id, direction);
      return;
    }
    const historyIndex = tab.historyIndex + (direction === "back" ? -1 : 1);
    const url = tab.history[historyIndex];
    if (!url) return;
    writeBrowserState(current => ({ ...current, tabs: current.tabs.map(item =>
      item.id === tab.id ? { ...item, historyIndex, url, title: titleForUrl(url) } : item) }));
  }

  const update = (recipe: (current: BrowserState) => BrowserState) => {
    writeBrowserState(recipe);
    setAddressDraft(null);
  };

  const openPalette = (seed = "") => {
    setPaletteQuery(seed);
    setPaletteIndex(0);
    setPaletteOpen(true);
  };

  const go = (raw: string, title?: string) => {
    const resolved = title ? { url: raw, title } : resolveInput(raw);
    if (!resolved || !state) { setNotice("Enter a web address or search term."); return; }
    if (resolved.url.startsWith("arc:search?")) {
      const query = searchQueryOf(resolved.url);
      resolved.url = desktopSearchUrl(query);
      resolved.title = query ? `Search · ${query}` : "Search";
    }
    update((current) => {
      const focusedTab = tabById(current, current.focusedTabId);
      const libraryPage =
        resolved.url.startsWith("arc:") &&
        resolved.url !== NEW_TAB &&
        !resolved.url.startsWith("arc:search?");
      if (
        libraryPage &&
        focusedTab &&
        (focusedTab.kind === "pinned" || focusedTab.kind === "favorite")
      ) {
        const tab = createTab(current.activeSpaceId, resolved.url, resolved.title);
        return {
          ...current,
          tabs: [...current.tabs, tab],
          activeTabId: tab.id,
          focusedTabId: tab.id,
        };
      }
      return navigateTab(current, current.focusedTabId, resolved.url, resolved.title);
    });
    setPaletteOpen(false);
    setMobileNav(false);
  };

  useEffect(() => {
    if (!desktop) return;
    document.documentElement.classList.add("desktop-shell");
    return () => document.documentElement.classList.remove("desktop-shell");
  }, [desktop]);

  useEffect(() => {
    if (!desktop) return;
    window.openArc?.setTitle(focused?.title || "Open Arc");
  }, [desktop, focused?.title]);

  useEffect(() => {
    if (findOpen || !focused) return;
    const id = webFrameContentsId(focused.id);
    if (id != null) void window.openArc?.stopFind(id);
  }, [findOpen, focused]);

  useEffect(() => {
    const failed = () => setNotice("Changes could not be saved. Free up space before closing this window.");
    window.addEventListener("open-arc-save-failed", failed);
    return () => window.removeEventListener("open-arc-save-failed", failed);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => { setNotice(null); setUndoState(null); }, 5000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (paletteOpen) document.getElementById("command-" + paletteIndex)?.scrollIntoView({ block: "nearest" });
  }, [paletteIndex, paletteOpen]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023px)");
    const sync = () => setCompactLayout(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!desktop || !window.openArc?.onFindResult) return;
    return window.openArc.onFindResult((result) => {
      const id = focused ? webFrameContentsId(focused.id) : null;
      if (id == null || result.webContentsId !== id) return;
      setFindActive(result.activeMatchOrdinal);
      setFindMatches(result.matches);
    });
  }, [desktop, focused]);

  useEffect(() => {
    if (!desktop || !window.openArc?.onDownload) return;
    return window.openArc.onDownload((filename) => {
      setNotice(filename ? `Saved ${filename}.` : "Download interrupted.");
    });
  }, [desktop]);

  useEffect(() => {
    if (!desktop || !window.openArc) return;
    return window.openArc.onOpenTab((url) => {
      const current = getBrowserSnapshot();
      if (!current) return;
      const tab = createTab(current.activeSpaceId, url, hostOf(url));
      writeBrowserState((state) => ({
        ...state,
        tabs: [...state.tabs, tab],
        activeTabId: tab.id,
        focusedTabId: tab.id,
        splitTabIds: [],
      }));
    });
  }, [desktop]);

  useEffect(() => {
    const syncMenu = () => {
      setMenuOpen(Boolean(document.querySelector("[role='menu'], [data-slot='dropdown-menu-content']")));
    };
    const observer = new MutationObserver(syncMenu);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      writeBrowserState((current) => {
        const next = archiveStale(current);
        const moved = next.tabs.filter(
          (tab) =>
            tab.kind === "archived" &&
            current.tabs.find((item) => item.id === tab.id)?.kind === "today",
        ).length;
        if (moved > 0) {
          setNotice(
            `${moved} Today ${moved === 1 ? "tab" : "tabs"} moved to the Archive.`,
          );
        }
        return next;
      });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (paletteOpen) {
      const id = window.setTimeout(() => paletteRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [paletteOpen]);

  function remember(current: BrowserState) {
    setUndoState(current);
  }

  function closeTab(tabId: string) {
    update((current) => {
      const tab = current.tabs.find((item) => item.id === tabId);
      if (!tab) return current;
      if (tab.kind === "favorite" || tab.kind === "pinned") {
        setUndoState(null);
        setNotice(
          tab.kind === "pinned"
            ? "Pinned tabs stay in the sidebar. Unpin a tab before closing it."
            : "Favorites stay in the sidebar. Remove a Favorite from its menu.",
        );
        return current;
      }
      remember(current);
      setNotice("Tab closed.");
      const remaining = current.tabs.filter((item) => item.id !== tabId);
      const live = remaining.filter(
        (item) =>
          item.spaceId === tab.spaceId &&
          item.kind !== "archived" &&
          item.kind !== "favorite",
      );
      let tabs = remaining;
      let activeTabId = current.activeTabId;
      if (live.length === 0) {
        const replacement = createTab(tab.spaceId);
        tabs = [...remaining, replacement];
        if (current.activeTabId === tabId) activeTabId = replacement.id;
      } else if (current.activeTabId === tabId || current.focusedTabId === tabId) {
        activeTabId = live.sort((a, b) => b.lastActiveAt - a.lastActiveAt)[0].id;
      }
      return {
        ...current,
        tabs,
        closed: [tab, ...current.closed].slice(0, 20),
        activeTabId,
        focusedTabId: activeTabId,
        splitTabIds: current.splitTabIds.filter((id) => id !== tabId),
      };
    });
  }

  function setKind(tabId: string, kind: TabKind) {
    update((current) => ({
      ...current,
      tabs: current.tabs.map((tab) =>
        tab.id === tabId ? { ...tab, kind, folderId: kind === "today" ? tab.folderId : null } : tab,
      ),
    }));
  }

  useEffect(() => {
    keyRef.current = {
      state,
      focused,
      peek,
      littleArc,
      paletteOpen,
      shortcutsOpen,
      focusMode,
      overviewOpen,
      mobileNav,
      findOpen,
    };
    actionRef.current = { closeTab, setKind, openPalette, openCapture: () => setCaptureOpen(true) };
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const {
        state,
        focused,
        peek,
        littleArc,
        paletteOpen,
        shortcutsOpen,
        focusMode,
        overviewOpen,
        mobileNav,
        findOpen,
      } = keyRef.current;
      if (event.isComposing) return;
      const meta = isApplePlatform() ? event.metaKey : event.ctrlKey;
      if (event.ctrlKey && event.key === "Tab" && state) {
        event.preventDefault();
        const tabs = liveTabs(state, state.activeSpaceId).filter(tab => tab.kind !== "favorite");
        if (!tabs.length) return;
        const index = tabs.findIndex(tab => tab.id === state.focusedTabId);
        const next = tabs[(index + (event.shiftKey ? -1 : 1) + tabs.length) % tabs.length];
        update(current => ({ ...current, activeTabId: next.id, focusedTabId: next.id,
          splitTabIds: [], tabs: current.tabs.map(tab => tab.id === next.id ? { ...tab, lastActiveAt: Date.now() } : tab) }));
        return;
      }
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        Boolean(target?.isContentEditable);

      if (event.key === "Escape") {
        if (peek) setPeek(null);
        else if (littleArc) setLittleArc(false);
        else if (paletteOpen) setPaletteOpen(false);
        else if (shortcutsOpen) setShortcutsOpen(false);
        else if (findOpen) setFindOpen(false);
        else if (focusMode) {
          toggleToolbar();
          setChromePeek(false);
        }
        else if (overviewOpen) setOverviewOpen(false);
        else if (mobileNav) setMobileNav(false);
        return;
      }
      if (meta && event.key.toLowerCase() === "k") {
        event.preventDefault();
        actionRef.current.openPalette();
        return;
      }
      if (meta && !event.shiftKey && event.key.toLowerCase() === "t") {
        event.preventDefault();
        if (focused?.url !== NEW_TAB) {
          update((current) => {
            const tab = createTab(current.activeSpaceId);
            return {
              ...current,
              tabs: [...current.tabs, tab],
              activeTabId: tab.id,
              focusedTabId: tab.id,
              splitTabIds: [],
            };
          });
        }
        actionRef.current.openPalette();
        return;
      }
      if ((meta && event.key.toLowerCase() === "r") || event.key === "F5") {
        event.preventDefault();
        if (focused) controlWebFrame(focused.id, "reload");
        return;
      }
      if (event.altKey && ["ArrowLeft", "ArrowRight"].includes(event.key) && focused) {
        event.preventDefault();
        traverse(focused, event.key === "ArrowLeft" ? "back" : "forward");
        return;
      }
      if (meta && event.shiftKey && event.key.toLowerCase() === "f") {
        event.preventDefault();
        toggleToolbar();
        setChromePeek(false);
        return;
      }
      if (event.key === "F11" || (event.metaKey && event.ctrlKey && event.key.toLowerCase() === "f")) {
        event.preventDefault();
        window.openArc?.fullscreen();
        return;
      }
      if (meta && !event.shiftKey && event.key.toLowerCase() === "f") {
        event.preventDefault();
        setFindOpen(true);
        return;
      }
      if (meta && (event.key === "=" || event.key === "+" || event.key === "-" || event.key === "0")) {
        event.preventDefault();
        const id = focused ? webFrameContentsId(focused.id) : null;
        if (id == null) return;
        const adjustment = event.key === "0" ? 0 : event.key === "-" ? -0.1 : 0.1;
        void window.openArc?.setZoom(id, adjustment).then(value => setNotice("Zoom " + Math.round(value * 100) + "%"));
        return;
      }
      if (meta && event.key.toLowerCase() === "l") {
        event.preventDefault();
        setAddressEditing(true);
        window.setTimeout(() => {
          const field = document.querySelector<HTMLInputElement>(
            'input[aria-label="Address and search"]',
          );
          field?.focus();
          field?.select();
        }, 0);
        return;
      }
      if (meta && event.key.toLowerCase() === "d") {
        event.preventDefault();
        if (focused) actionRef.current.setKind(focused.id, focused.kind === "pinned" ? "today" : "pinned");
        return;
      }
      if (meta && !event.shiftKey && event.key.toLowerCase() === "s") {
        event.preventDefault();
        update((current) => ({ ...current, sidebarOpen: !current.sidebarOpen }));
        return;
      }
      if (meta && event.shiftKey && event.key.toLowerCase() === "s") {
        event.preventDefault();
        actionRef.current.openCapture();
        return;
      }
      if (meta && event.shiftKey && event.key.toLowerCase() === "c" && focused && isWebUrl(focused.url)) {
        event.preventDefault();
        void navigator.clipboard.writeText(focused.url);
        return;
      }
      if (meta && event.shiftKey && event.key.toLowerCase() === "n") {
        event.preventDefault();
        setLittleArc(true);
        return;
      }
      if (meta && event.key.toLowerCase() === "w") {
        event.preventDefault();
        if (state) actionRef.current.closeTab(state.focusedTabId);
        return;
      }
      if (meta && event.shiftKey && event.key.toLowerCase() === "t") {
        event.preventDefault();
        update((current) => {
          const [closed, ...rest] = current.closed;
          if (!closed) return current;
          const restored = {
            ...closed,
            folderId: closed.spaceId === current.activeSpaceId ? closed.folderId : null,
            spaceId: current.activeSpaceId,
            kind: "today" as const,
          };
          return {
            ...current,
            closed: rest,
            tabs: [...current.tabs, restored],
            activeTabId: restored.id,
            focusedTabId: restored.id,
            splitTabIds: [],

          };
        });
        return;
      }
      if (meta && event.key === "\\") {
        event.preventDefault();
        update((current) => {
          if (current.splitTabIds.length >= 3) {
            return { ...current, splitTabIds: [], focusedTabId: current.activeTabId };
          }
          const tab = createTab(current.activeSpaceId);
          return {
            ...current,
            tabs: [...current.tabs, tab],
            splitTabIds: [...current.splitTabIds, tab.id],
            focusedTabId: tab.id,
          };
        });
        return;
      }
      if (!typing && event.key === "?") {
        event.preventDefault();
        setShortcutsOpen(true);
      }
      if (meta && state && /^[1-9]$/.test(event.key)) {
        const next = state.spaces[Number(event.key) - 1];
        if (next) {
          event.preventDefault();
          update((current) => ensureSpace(current, next.id));
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const stopShortcut = window.openArc?.onShortcut((shortcut) => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: shortcut.key,
          ctrlKey: shortcut.control,
          metaKey: shortcut.meta,
          altKey: shortcut.alt,
          shiftKey: shortcut.shift,
          bubbles: true,
        }),
      );
    });
    return () => {
      window.removeEventListener("keydown", onKey);
      stopShortcut?.();
    };
  }, []);

  const paletteItems: PaletteItem[] = (() => {
    if (!state || !paletteOpen) return [];
    const query = paletteQuery.trim().toLowerCase();
    const items: PaletteItem[] = [];
    const add = (item: PaletteItem) => {
      if (!query || `${item.label} ${item.hint}`.toLowerCase().includes(query)) items.push(item);
    };
    const openUrl = (url: string) => {
      go(url);
    };
    add({ id: "toolbar", label: focusMode ? "Show tabs and toolbar" : "Hide tabs and toolbar",
      hint: apple ? "⌘⇧F" : "Ctrl+Shift+F", run: () => { toggleToolbar(); setPaletteOpen(false); } });
    add({ id: "resources", label: "UI resources", hint: "Icons, color, type and components", run: () => go("arc:resources") });
    add({ id: "library", label: "Library", hint: "Archive, Notes, Easels, Boosts", run: () => openUrl("arc:library") });
    add({ id: "settings", label: "Search settings", hint: "Privacy and suggestions", run: () => {
      setPaletteOpen(false);
      setSettings(true);
    } });
    add({ id: "archive", label: "Archive", hint: "Restore a Today tab", run: () => openUrl("arc:archive") });
    add({ id: "notes", label: "Notes", hint: "Library", run: () => openUrl("arc:notes") });
    add({ id: "easels", label: "Jam board", hint: "Sketch and stickies", run: () => openUrl("arc:easels") });
    add({
      id: "multitask",
      label: "Multitasking",
      hint: "See every open tab",
      run: () => {
        setOverviewOpen(true);
        setPaletteOpen(false);
      },
    });
    add({ id: "boosts", label: "Boosts", hint: "Library", run: () => openUrl("arc:boosts") });
    add({
      id: "theme",
      label: "Edit theme",
      hint: "Space colors, appearance, and fonts",
      run: () => {
        setThemeOpen(true);
        setPaletteOpen(false);
      },
    });
    add({
      id: "screenshot",
      label: "Screenshot",
      hint: apple ? "⌘⇧S" : "Ctrl+Shift+S",
      run: () => {
        setCaptureOpen(true);
        setPaletteOpen(false);
      },
    });
    add({ id: "history", label: "History", hint: "Library", run: () => openUrl("arc:history") });
    add({
      id: "little",
      label: "Little Arc",
      hint: apple ? "⌘⇧N" : "Ctrl+Shift+N",
      run: () => {
        setLittleArc(true);
        setPaletteOpen(false);
      },
    });
    add({
      id: "clear",
      label: "Clear Today tabs",
      hint: "Move them to the Archive",
      run: () => {
        if (!window.confirm("Move unused Today tabs in this Space to the Archive?")) return;
        update((current) => {
          remember(current);
          return {
            ...current,
            tabs: current.tabs.map((tab) =>
              tab.spaceId === current.activeSpaceId &&
              tab.kind === "today" &&
              tab.id !== current.activeTabId && !current.splitTabIds.includes(tab.id)
                ? { ...tab, kind: "archived" }
                : tab,
            ),
          };
        });
        setNotice("Unused Today tabs moved to the Archive.");
        setPaletteOpen(false);
      },
    });
    add({
      id: "split",
      label: "Split view",
      hint: apple ? "⌘\\" : "Ctrl+\\",
      run: () => {
        update((current) => {
          const tab = createTab(current.activeSpaceId);
          return {
            ...current,
            tabs: [...current.tabs, tab],
            splitTabIds: [...current.splitTabIds, tab.id].slice(0, 3),
            focusedTabId: tab.id,
          };
        });
        setPaletteOpen(false);
      },
    });
    for (const item of state.spaces) {
      add({
        id: item.id,
        label: `Space · ${item.name}`,
        hint: item.icon,
        run: () => {
          update((current) => ensureSpace(current, item.id));
          setPaletteOpen(false);
        },
      });
    }
    for (const tab of state.tabs.filter((item) => item.kind !== "archived")) {
      add({
        id: tab.id,
        label: tab.title,
        hint: hostOf(tab.url),
        run: () => {
          update((current) => ({
            ...ensureSpace(current, tab.spaceId),
            activeTabId: tab.kind === "favorite" ? current.activeTabId : tab.id,
            focusedTabId: tab.id,
            tabs: current.tabs,
          }));
          if (tab.kind === "favorite") {
            update((current) => {
              const existing = current.tabs.find(
                (item) =>
                  item.spaceId === tab.spaceId &&
                  item.kind === "today" &&
                  item.url === tab.url,
              );
              if (existing) {
                return { ...current, activeTabId: existing.id, focusedTabId: existing.id };
              }
              const opened = createTab(tab.spaceId, tab.url, tab.title);
              return {
                ...current,
                tabs: [...current.tabs, opened],
                activeTabId: opened.id,
                focusedTabId: opened.id,
              };
            });
          }
          setPaletteOpen(false);
        },
      });
    }
    if (paletteQuery.trim()) {
      items.unshift({
        id: "peek",
        label: `Peek “${paletteQuery.trim()}”`,
        hint: "Preview without leaving",
        run: () => {
          const resolvedPeek = resolveInput(paletteQuery);
          if (!resolvedPeek) return;
          setPeek(resolvedPeek);
          setPaletteOpen(false);
        },
      });
      const resolved = resolveInput(paletteQuery);
      if (resolved) {
        items.unshift({
          id: "go",
          label: resolved.url.startsWith("arc:search?")
            ? `Search ${state.searchEngine} for “${paletteQuery.trim()}”`
            : `Open ${resolved.title}`,
          hint: resolved.url.startsWith("arc:search?") ? state.searchEngine : "Command Bar",
          run: () => go(paletteQuery),
        });
      }
      const query = paletteQuery.trim().toLowerCase();
      livePaletteSuggestions
        .filter((suggestion) => suggestion.toLowerCase() !== query)
        .slice(0, 8)
        .forEach((suggestion, index) => {
          items.splice(1 + index, 0, {
            id: `suggest-${suggestion}`,
            label: suggestion,
            hint: "Google",
            run: () => go(suggestion),
          });
        });
    }
    if (query && "ui resources".startsWith(query) || query === "resources") {
      const match = items.findIndex(item => item.id === "resources");
      if (match > 0) items.unshift(...items.splice(match, 1));
    }
    return items.slice(0, 16);
  })();

  if (!desktopReady) {
    return <div className="h-dvh bg-[#1b1430]" />;
  }

  if (!desktop) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#14121c] px-6 text-[#f4f0e8]">
        <div className="max-w-md">
          <p className="text-sm tracking-[0.16em] text-white/45 uppercase">Open Arc</p>
          <h1 className="mt-3 text-4xl tracking-tight">A desktop browser</h1>
          <p className="mt-4 text-sm leading-6 text-white/70">
            Open Arc opens sites in its own window. Start it from the project folder:
          </p>
          <pre className="mt-4 overflow-auto rounded-2xl bg-white/8 px-4 py-3 text-sm">npm run desktop</pre>
        </div>
      </main>
    );
  }

  if (!state || !space || !activeTab || !focused) {
    return (
      <div className="desktop-wallpaper grid h-dvh place-items-center text-[var(--ink)]">
        <div className="glass-panel rounded-[20px] px-8 py-6 text-center">
          <p className="font-heading text-4xl">Open Arc</p>
          <p className="mt-2 text-sm text-[var(--muted-ink)]">Opening your Spaces…</p>
        </div>
      </div>
    );
  }

  const favorites = state.tabs
    .filter((tab) => tab.kind === "favorite" && tab.spaceId === space.id)
    ;
  const pinned = tabsInSpace(state, space.id, "pinned");
  const today = tabsInSpace(state, space.id, "today");
  const folders = state.folders.filter((folder) => folder.spaceId === space.id);
  const shared = pageProps(state, space.name);
  const splitTabs = state.splitTabIds
    .map((id) => tabById(state, id))
    .filter((tab): tab is Tab => Boolean(tab));

  const openFavorite = (tab: Tab) => {
    update((current) => ({
      ...current,
      activeTabId: tab.id,
      focusedTabId: tab.id,
      splitTabIds: [],
      tabs: current.tabs.map((item) =>
        item.id === tab.id ? { ...item, lastActiveAt: Date.now() } : item,
      ),
    }));
    setMobileNav(false);
  };

  const selectTab = (tab: Tab) => {
    update((current) => ({
      ...current,
      activeSpaceId: tab.spaceId,
      splitTabIds: [],
      activeTabId: tab.id,
      focusedTabId: tab.id,
      tabs: current.tabs.map((item) =>
        item.id === tab.id ? { ...item, lastActiveAt: Date.now(), kind: item.kind === "archived" ? "today" : item.kind } : item,
      ),
    }));
    setMobileNav(false);
  };

  const renderTabRow = (tab: Tab) => {
    const selected = tab.id === state.activeTabId || state.splitTabIds.includes(tab.id);
    return (
      <div
        key={tab.id}
        draggable
        onDragStart={(event) => event.dataTransfer.setData("text/tab-id", tab.id)}
        className="tab-row group flex h-[34px] items-center"
        data-selected={selected ? "true" : "false"}
      >
        <button
          type="button"
          onClick={() => selectTab(tab)}
          onDoubleClick={() => {
            setRenameTabId(tab.id);
            setRenameValue(tab.title);
          }}
          className="flex min-w-0 flex-1 items-center gap-2 px-2 text-left"
        >
          <SiteIcon url={tab.url} title={tab.title} />
          <span className="truncate text-[13px] text-[var(--ink)]/80">{tab.title}</span>
        </button>
        <button
          type="button"
          aria-label={tab.kind === "pinned" ? `Unpin ${tab.title}` : `Close ${tab.title}`}
          onClick={() => tab.kind === "pinned" ? setKind(tab.id, "today") : closeTab(tab.id)}
          className="mr-1 rounded-md p-1 text-[var(--ink)] opacity-0 group-hover:opacity-70 hover:bg-black/5"
        >
          {tab.kind === "pinned" ? <Pin size={14}/> : <X className="size-3.5" />}
        </button>
      </div>
    );
  };

  function addFavorite() {
    if (!focused || !isWebUrl(focused.url)) return;
    if (favorites.some(item => item.url === focused.url)) {
      setNotice("Already in Favorites.");
      return;
    }
    update(current => ({ ...current, tabs: [...current.tabs,
      createTab(current.activeSpaceId, focused.url, focused.title, "favorite")] }));
    setNotice("Added to Favorites.");
  }

  const sidebar = (
    <aside className="sidebar-glass flex h-full w-[252px] shrink-0 flex-col overflow-hidden text-[var(--ink)]">
      <div className={cn("drag-region flex items-center justify-end px-3", apple ? "h-12" : "h-6")}>
        <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="Close sidebar" onClick={() => setMobileNav(false)}><X /></Button>
      </div>
      <div className="space-heading flex items-center gap-2 px-3 pb-4">
        <button className="flex min-w-0 flex-1 items-center gap-2.5 text-left" onClick={() => setThemeOpen(true)} title="Edit theme">
          <span className="space-badge"><SpaceIcon name={space.name} /></span>
          <span className="flex min-w-0 flex-col">
            <span className="flex items-center gap-1.5 text-[15px] font-semibold"><span className="truncate">{space.name}</span><ChevronDown size={14}/></span>
            <span className="truncate text-[12px] opacity-65">{profiles.find(profile => profile.id === activeProfileId())?.name ?? "Personal"}</span>
          </span>
        </button>
        <button aria-label="Search tabs" className="grid size-8 place-items-center rounded-lg hover:bg-white/20" onClick={() => openPalette()}>
          <Search size={17}/>
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          const tab = createTab(space.id);
          update((current) => ({
            ...current,
            tabs: [...current.tabs, tab],
            activeTabId: tab.id,
            focusedTabId: tab.id,
          }));
          openPalette();
        }}
        className="new-tab-button mx-2 mb-2 flex h-9 items-center gap-2 rounded-[10px] px-2 text-left text-[13px] hover:bg-white/45"
      >
        <ActionIcon kind="plus" />
        <span className="flex-1">New Tab</span>
        <span className="text-[11px] text-[var(--ink)]/35">{shortcutLabel("Mod+T")}</span>
      </button>

      <div className="tab-scroll mt-3 min-h-0 flex-1 space-y-4 overflow-auto px-2 pb-2">
        <div>
          <div className="flex items-center justify-between pr-1">
            <p className="section-label">Favorites</p>
            <button type="button" aria-label="Add favorite" title="Add current page" disabled={!isWebUrl(focused.url)}
              className="rounded-md p-1 hover:bg-white/25 disabled:opacity-30" onClick={addFavorite}><Star size={14}/></button>
          </div>
          {favorites.map(tab => (
            <div key={tab.id} className="tab-row group flex h-9 items-center" data-selected={tab.id === state.activeTabId}>
              <button type="button" title={tab.url} onClick={() => openFavorite(tab)} className="flex min-w-0 flex-1 items-center gap-2.5 px-2 text-left">
                <SiteIcon url={tab.url} title={tab.title} />
                <span className="truncate text-[13px]">{tab.title}</span>
              </button>
              <button aria-label={`Remove ${tab.title} from Favorites`} className="mr-1 rounded-md p-1 opacity-0 group-hover:opacity-80 focus-visible:opacity-100"
                onClick={() => update(current => ({ ...current, tabs: current.tabs.filter(item => item.id !== tab.id) }))}><X size={14}/></button>
            </div>
          ))}
        </div>
        {pinned.length > 0 ? (
          <div>
            <p className="section-label">Pinned</p>
            {pinned.map(renderTabRow)}
          </div>
        ) : null}
        {folders.map((folder) => (
          <div
            key={folder.id}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              const tabId = event.dataTransfer.getData("text/tab-id");
              update((current) => ({
                ...current,
                tabs: current.tabs.map((tab) =>
                  tab.id === tabId ? { ...tab, folderId: folder.id } : tab,
                ),
              }));
            }}
          >
            <p className="section-label flex items-center gap-2">
              <FolderIcon />
              {folder.name}
            </p>
            <div className="nested-row">
              {today.filter((tab) => tab.folderId === folder.id).map(renderTabRow)}
            </div>
          </div>
        ))}
        <div
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            const tabId = event.dataTransfer.getData("text/tab-id");
            update((current) => ({
              ...current,
              tabs: current.tabs.map((tab) =>
                tab.id === tabId ? { ...tab, folderId: null } : tab,
              ),
            }));
          }}
        >
          <div className="flex items-center gap-2 px-2 pb-1">
            <p className="section-label px-0 pb-0">Today</p>
            <span className="count-pill">{today.filter((tab) => !tab.folderId).length}</span>
            <button
              type="button"
              className="ml-auto text-[11px] text-[var(--ink)]/50 hover:text-[var(--ink)]"
              onClick={() => {
                if (!window.confirm("Move unused Today tabs in this Space to the Archive?")) return;
                update((current) => {
                  remember(current);
                  return {
                    ...current,
                    tabs: current.tabs.map((tab) =>
                      tab.spaceId === current.activeSpaceId &&
                      tab.kind === "today" &&
                      tab.id !== current.activeTabId && !current.splitTabIds.includes(tab.id)
                        ? { ...tab, kind: "archived" }
                        : tab,
                    ),
                  };
                });
                setNotice("Unused Today tabs moved to the Archive.");
              }}
            >
              Clear
            </button>
          </div>
          {today.filter((tab) => !tab.folderId).map(renderTabRow)}
        </div>
      </div>

      <div className="border-t border-white/40 px-2 py-2">
        <div className="tool-grid">
        <button type="button" className="tab-row flex h-8 w-full items-center gap-2 px-2 text-left text-[13px]" onClick={() => go("arc:library")}>
          <ActionIcon kind="library" />
          Library
        </button>
        <button type="button" className="tab-row flex h-8 w-full items-center gap-2 px-2 text-left text-[13px]" onClick={() => go("arc:archive")}>
          <ActionIcon kind="archive" />
          Archive
        </button>
        <button type="button" className="tab-row flex h-8 w-full items-center gap-2 px-2 text-left text-[13px]" onClick={() => go("arc:easels")}>
          <ActionIcon kind="jam" />
          Jam
        </button>
        <button type="button" className="tab-row flex h-8 w-full items-center gap-2 px-2 text-left text-[13px]" onClick={() => setOverviewOpen(true)}>
          <ActionIcon kind="stage" />
          Stage
        </button>
        </div>
        <div className="space-strip mt-2 flex items-center gap-1 overflow-x-auto px-1">
          {state.spaces.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.name}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                const tabId = event.dataTransfer.getData("text/tab-id");
                update((current) => ({
                  ...current,
                  tabs: current.tabs.map((tab) =>
                    tab.id === tabId ? { ...tab, spaceId: item.id, folderId: null } : tab,
                  ),
                }));
              }}
              onClick={() => update((current) => ensureSpace(current, item.id))}
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-[10px]",
                item.id === space.id ? "space-current" : "opacity-55 hover:opacity-100",
              )}
            >
              <SpaceIcon name={item.name} />
            </button>
          ))}
          <button
            type="button"
            aria-label="Search settings"
            className="ml-auto grid size-8 shrink-0 place-items-center rounded-[10px] hover:bg-white/25"
            onClick={() => setSettings(true)}
          >
            <Settings2 size={16} />
          </button>
          <button
            type="button"
            aria-label="New Space"
            onClick={() => {
              setSpaceName("");
              setSpaceDialog(true);
            }}
            className="grid size-8 place-items-center rounded-[10px] hover:bg-white/45"
          >
            <ActionIcon kind="plus" />
          </button>
        </div>
      </div>
    </aside>
  );

  const overlayCover =
    paletteOpen ||
    shortcutsOpen ||
    themeOpen ||
    captureOpen ||
    spaceDialog ||
    Boolean(renameTabId) ||
    overviewOpen ||
    mobileNav ||
    menuOpen;


  const syncGuest = (tabId: string, url: string, title?: string) => {
    if (!isWebUrl(url)) return;
    const move = title ? undefined : guestMove.current.get(tabId);
    if (!title) guestMove.current.delete(tabId);
    writeBrowserState((current) => {
      const tab = tabById(current, tabId);
      if (!tab) return current;
      if (tab.url === url && (!title || tab.title === title)) return current;
      let history = tab.history;
      let historyIndex = tab.historyIndex;
      if (move === "back") historyIndex = Math.max(0, tab.historyIndex - 1);
      else if (move === "forward") historyIndex = Math.min(tab.history.length - 1, tab.historyIndex + 1);
      else if (tab.url !== url && samePage(tab.url, url)) {
        history = tab.history.map((entry, index) => (index === tab.historyIndex ? url : entry));
      } else if (tab.url !== url) {
        history = [...tab.history.slice(0, tab.historyIndex + 1), url];
        historyIndex = history.length - 1;
      }
      if (move) history = history.map((entry, i) => i === historyIndex ? url : entry);
      const nextTab = {
        ...tab,
        url,
        title: title || (tab.url === url ? tab.title : titleForUrl(url)),
        history,
        historyIndex,
        lastActiveAt: Date.now(),
      };
      const next = {
        ...current,
        tabs: current.tabs.map((item) => (item.id === tabId ? nextTab : item)),
      };
      if (tab.url !== url) return pushHistory(next, nextTab);
      return { ...next, history: current.history.map(entry => entry.url === url ? { ...entry, title: nextTab.title } : entry) };
    });
  };

  const viewFor = (tab: Tab) => (
    <PageView
      tab={tab}
      {...shared}
      boostCss={boostForUrl(state.boosts, tab.url)}
      archiveAfterHours={state.archiveAfterHours}
      partition={`persist:open-arc-${activeProfileId()}`}
      onGuestNavigate={(url) => syncGuest(tab.id, url)}
      onGuestTitle={(title) => syncGuest(tab.id, tabById(getBrowserSnapshot() ?? state, tab.id)?.url ?? tab.url, title)}
      onGuestHistory={(history) =>
        setGuestHistory((current) =>
          current[tab.id]?.back === history.back && current[tab.id]?.forward === history.forward
            ? current
            : { ...current, [tab.id]: history },
        )
      }
      onArchiveHours={(hours) =>
        update((current) => ({ ...current, archiveAfterHours: hours }))
      }
      onOpen={go}
      onSearch={go}
      onRestore={(tabId) => setKind(tabId, "today")}
      onNotes={(notes) => update((current) => ({ ...current, notes }))}
      onEasels={(easels) => update((current) => ({ ...current, easels }))}
      onBoosts={(boosts) => update((current) => ({ ...current, boosts }))}
    />
  );

  const pageHost = focused.url === NEW_TAB ? "" : hostOf(focused.url);
  const showUrl = addressHover || addressEditing;
  const dark = state.appearance === "dark" || (state.appearance === "auto" && systemDark);
  const stops = themeStops(space, dark);
  const embedded = false;
  const previousHistoryIndex = (() => {
    for (let index = focused.historyIndex - 1; index >= 0; index -= 1) {
      if (!samePage(focused.history[index], focused.url)) return index;
    }
    return -1;
  })();
  const nextHistoryIndex = (() => {
    for (let index = focused.historyIndex + 1; index < focused.history.length; index += 1) {
      if (!samePage(focused.history[index], focused.url)) return index;
    }
    return -1;
  })();
  const canGoBack = previousHistoryIndex >= 0 || Boolean(guestHistory[focused.id]?.back);
  const canGoForward = nextHistoryIndex >= 0 || Boolean(guestHistory[focused.id]?.forward);
  const lightsInset = apple && (compactLayout || !state.sidebarOpen);
  const chromeHidden = focusMode && !chromePeek && !addressEditing && !findOpen;

  return (
    <div
      className="desktop-wallpaper h-dvh p-2 text-[var(--ink)] md:p-4"
      data-appearance={dark ? "dark" : "light"}
      style={{
        ["--space-tint" as string]: space.tint,
        ["--theme-a" as string]: stops[0],
        ["--theme-b" as string]: stops[1],
        ["--theme-c" as string]: stops[2],
        ["--theme-grain" as string]: String(space.grain),
        ["--ui-font" as string]: fontStack(state.uiFont),
        ["--heading-font" as string]:
          state.uiFont === "geist"
            ? "var(--font-fraunces), ui-serif, Georgia, serif"
            : fontStack(state.uiFont),
        ["--page-font" as string]:
          state.pageFont === "match" ? "inherit" : fontStack(state.pageFont),
        ["--page-scale" as string]: String(state.pageFontSize / 100),
      }}
    >
    <div ref={windowRef} className="app-window window-scrim flex h-full overflow-hidden">
      {state.sidebarOpen ? <div className="hidden h-full lg:flex">{sidebar}</div> : null}
      {mobileNav ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          {sidebar}
          <button type="button" className="flex-1 bg-black/25 backdrop-blur-sm" aria-label="Dismiss sidebar" onClick={() => setMobileNav(false)} />
        </div>
      ) : null}

      <div className={cn("flex min-w-0 flex-1 flex-col", focusMode ? "p-0" : "p-1.5 lg:pl-1")}>
        <div
          className="content-card relative flex min-h-0 flex-1 flex-col"

        >
        {chromeHidden ? (
          <button type="button" aria-label="Show tabs and toolbar" onClick={toggleToolbar}
            className="chrome-hotzone"
            onMouseEnter={() => {
              if (chromeTimer.current) window.clearTimeout(chromeTimer.current);
              setChromePeek(true);
            }}
          />
        ) : null}
        <div
          className="chrome-stack"
          data-hidden={chromeHidden ? "true" : "false"}
          aria-hidden={chromeHidden}
          inert={chromeHidden}
          onMouseLeave={() => {
            if (!focusMode || addressEditing || findOpen) return;
            if (chromeTimer.current) window.clearTimeout(chromeTimer.current);
            chromeTimer.current = window.setTimeout(() => setChromePeek(false), 280);
          }}
          onMouseEnter={() => {
            if (chromeTimer.current) window.clearTimeout(chromeTimer.current);
            if (focusMode) setChromePeek(true);
          }}
        >
        <div className="chrome-stack-inner">
          {compactLayout || !state.sidebarOpen ? <div className={cn("content-tabs drag-region", lightsInset ? "lights-inset" : "")} aria-label="Open tabs">
            {[
              ...favorites.filter((tab) => tab.id === state.activeTabId),
              ...pinned,
              ...today,
            ].map((tab) => {
              const selected = tab.id === state.activeTabId || state.splitTabIds.includes(tab.id);
              return (
                <div key={tab.id} className="content-tab" data-selected={selected ? "true" : "false"}>
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                    onClick={() => (tab.kind === "favorite" ? openFavorite(tab) : selectTab(tab))}
                  >
                    <SiteIcon url={tab.url} title={tab.title} />
                    <span className="truncate text-[12px]">{tab.title}</span>
                  </button>
                  {tab.kind !== "favorite" ? (
                    <button
                      type="button"
                      aria-label={`Close ${tab.title}`}
                      className="rounded-full p-0.5 text-[var(--ink)]/40 hover:bg-black/5 hover:text-[var(--ink)]"
                      onClick={() => closeTab(tab.id)}
                    >
                      <X className="size-3" />
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div> : null}
          <header className={cn("group/bar drag-region flex items-center gap-1 px-2 py-2", focused.url === NEW_TAB && splitTabs.length === 0 ? "" : "card-toolbar")}>
            <Button variant="ghost" size="icon-sm" className="no-drag lg:hidden" aria-label="Open Spaces and tabs" onClick={() => setMobileNav(true)}>
              <Menu />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="no-drag hidden lg:inline-flex"
              aria-label="Toggle sidebar"
              onClick={() => update((current) => ({ ...current, sidebarOpen: !current.sidebarOpen }))}
            >
              <PanelLeft />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Back"
              disabled={!canGoBack}
              onClick={() => traverse(focused, "back")}
            >
              <ArrowLeft />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden sm:inline-flex"
              aria-label="Forward"
              disabled={!canGoForward}
              onClick={() => traverse(focused, "forward")}
            >
              <ArrowRight />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Reload"
              onClick={() => {
                if (controlWebFrame(focused.id, "reload")) return;
                update((current) => ({
                  ...current,
                  tabs: current.tabs.map((tab) =>
                    tab.id === current.focusedTabId ? { ...tab, reloadKey: tab.reloadKey + 1 } : tab,
                  ),
                }));
              }}
            >
              <RotateCw />
            </Button>
            {addressEditing ? (
              <form
                ref={addressFormRef}
                className="relative min-w-0 flex-1"
                onSubmit={(event: FormEvent) => {
                  event.preventDefault();
                  const chosen =
                    addressSuggestIndex >= 0
                      ? addressSuggestions[addressSuggestIndex] ?? address
                      : address;
                  go(chosen || focused.url);
                  setAddressEditing(false);
                  setAddressSuggestIndex(-1);
                }}
              >
                <div className="address-pill flex h-8 items-center gap-2 rounded-[10px] px-3">
                  <Search className="size-3.5 text-[var(--ink)]/40" />
                  <input
                    ref={addressRef}
                    value={address}
                    autoComplete="off"
                    spellCheck={false}
                    role="combobox"
                    aria-controls="address-suggestions"
                    aria-expanded={addressSuggestions.length > 0}
                    aria-autocomplete="list"
                    onChange={(event) => {
                      setAddressDraft(event.target.value);
                      setAddressSuggestIndex(-1);
                    }}
                    onFocus={(event) => {
                      setAddressDraft(displayUrl(focused.url));
                      event.currentTarget.select();
                    }}
                    onBlur={() => {
                      window.setTimeout(() => {
                        if (addressFormRef.current?.contains(document.activeElement)) return;
                        setAddressDraft(null);
                        setAddressEditing(false);
                        setAddressSuggestIndex(-1);
                      }, 0);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        setAddressDraft(null);
                        setAddressEditing(false);
                        setAddressSuggestIndex(-1);
                        return;
                      }
                      const action = suggestionFromKey(event, addressSuggestions, addressSuggestIndex);
                      if (!action) return;
                      setAddressSuggestIndex(action.index);
                      if (action.pick) {
                        setAddressDraft(action.pick);
                        if (event.key !== "Tab" && event.key !== "ArrowRight") {
                          go(action.pick);
                          setAddressEditing(false);
                          setAddressSuggestIndex(-1);
                        }
                      }
                    }}
                    placeholder={`Search ${state.searchEngine} or enter address`}
                    aria-label="Address and search"
                    className="h-full w-full bg-transparent text-[13px] text-[var(--ink)] outline-none placeholder:text-[var(--ink)]/35"
                  />
                </div>
                <PortalSuggestionMenu
                  anchorRef={addressFormRef}
                  open={addressEditing && addressSuggestions.length > 0}
                  id="address-suggestions"
                  query={address}
                  suggestions={addressSuggestions}
                  activeIndex={addressSuggestIndex}
                  onActive={setAddressSuggestIndex}
                  onPick={(suggestion) => {
                    go(suggestion);
                    setAddressDraft(null);
                    setAddressEditing(false);
                    setAddressSuggestIndex(-1);
                  }}
                />
              </form>
            ) : (
              <button
                type="button"
                onMouseEnter={() => setAddressHover(true)}
                onMouseLeave={() => setAddressHover(false)}
                onClick={() => {
                  setAddressEditing(true);
                  window.setTimeout(() => addressRef.current?.focus(), 0);
                }}
                className="address-pill group mx-auto flex h-8 min-w-0 max-w-xl flex-1 items-center gap-2 rounded-[10px] px-3 text-left text-[13px]"
              >
                {showUrl && focused.url !== NEW_TAB ? (
                  <span className="min-w-0 truncate text-[var(--ink)]/80">{displayUrl(focused.url)}</span>
                ) : (
                  <>
                    <SiteIcon url={focused.url} title={focused.title} />
                    {pageHost ? <span className="shrink-0 font-medium text-[var(--ink)]">{pageHost}</span> : null}
                    {pageHost ? <span className="text-[var(--ink)]/30">·</span> : null}
                    <span className="min-w-0 truncate text-[var(--ink)]/65">
                      {focused.url === NEW_TAB ? "Search or enter address" : focused.title}
                    </span>
                  </>
                )}
              </button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden sm:inline-flex sm:opacity-0 sm:group-hover/bar:opacity-100 sm:focus-visible:opacity-100"
              aria-label={focused.kind === "pinned" ? "Unpin tab" : "Pin tab"}
              onClick={() => setKind(focused.id, focused.kind === "pinned" ? "today" : "pinned")}
            >
              <Bookmark />
            </Button>
            <Button variant="ghost" size="icon-sm" className="hidden sm:inline-flex" aria-label="Screenshot" onClick={() => setCaptureOpen(true)}>
              <Camera />
            </Button>
            <Button variant="ghost" size="icon-sm" className="hidden md:inline-flex" aria-label={splitTabs.length ? "Exit split view" : "Split view"} onClick={() => {
              update((current) => {
                if (current.splitTabIds.length) {
                  return { ...current, splitTabIds: [], focusedTabId: current.activeTabId };
                }
                const tab = createTab(current.activeSpaceId);
                return {
                  ...current,
                  tabs: [...current.tabs, tab],
                  splitTabIds: [tab.id],
                  focusedTabId: tab.id,
                };
              });
            }}>
              <Columns2 />
            </Button>
            <Button variant="ghost" size="icon-sm"
              aria-label={focusMode ? "Keep tabs and toolbar visible" : "Hide tabs and toolbar"}
              title={(focusMode ? "Keep visible" : "Hide tabs and toolbar") + (apple ? " (⌘⇧F)" : " (Ctrl+Shift+F)")}
              onClick={toggleToolbar}>
              {focusMode ? <PanelTopOpen /> : <PanelTopClose />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="More"><MoreHorizontal /></Button>} />
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => openPalette()}>Command Bar</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setThemeOpen(true)}>Theme</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setCaptureOpen(true)}>Screenshot</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLittleArc(true)}>Little Arc</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setOverviewOpen(true)}>Multitasking</DropdownMenuItem>
                <DropdownMenuItem onClick={() => go("arc:easels")}>Jam board</DropdownMenuItem>
                <DropdownMenuItem onClick={() => focused && setPeek({ url: focused.url, title: focused.title })}>Peek this page</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setKind(focused.id, focused.kind === "pinned" ? "today" : "pinned")}>
                  {focused.kind === "pinned" ? "Unpin tab" : "Pin tab"}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    update((current) => {
                      remember(current);
                      return {
                        ...current,
                        tabs: current.tabs.map((tab) =>
                          tab.id === focused.id ? { ...tab, kind: "archived" } : tab,
                        ),
                      };
                    });
                    setNotice("Tab moved to the Archive.");
                  }}
                >
                  Archive tab
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!isWebUrl(focused.url)} onClick={addFavorite}>
                  Add to Favorites
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setNameDraft("");
                    setNameDialog("folder");
                  }}
                >
                  New folder
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setRenameTabId(focused.id); setRenameValue(focused.title); }}>
                  Rename tab
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => toggleToolbar()}>
                  {focusMode ? "Show tabs and toolbar" : "Hide tabs and toolbar"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFindOpen(true)}>Find in page</DropdownMenuItem>
                <DropdownMenuSeparator />
                {profiles.map((profile) => (
                  <DropdownMenuItem
                    key={profile.id}
                    onClick={() => {
                      switchProfile(profile.id);
                      window.location.reload();
                    }}
                  >
                    {profile.id === activeProfileId() ? "✓ " : ""}
                    {profile.name}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem
                  onClick={() => {
                    setNameDraft("");
                    setNameDialog("profile");
                  }}
                >
                  New profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setSettings(true)}>Search settings</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShortcutsOpen(true)}>Keyboard shortcuts</DropdownMenuItem>
                {isWebUrl(focused.url) ? (
                  <DropdownMenuItem onClick={() => void window.openArc?.openExternal(focused.url)}>
                    Open in system browser
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
        <FindBar
          open={findOpen}
          query={findQuery}
          activeMatch={findActive}
          matches={findMatches}
          onQuery={(value) => {
            setFindQuery(value);
            setFindActive(0);
            setFindMatches(0);
            const id = webFrameContentsId(focused.id);
            if (id != null && value) void window.openArc?.findInPage(id, value, true, false);
            if (id != null && !value) void window.openArc?.stopFind(id);
          }}
          onFind={(forward) => {
            const id = webFrameContentsId(focused.id);
            if (id != null && findQuery) void window.openArc?.findInPage(id, findQuery, forward, true);
          }}
          onClose={() => {
            const id = webFrameContentsId(focused.id);
            if (id != null) void window.openArc?.stopFind(id);
            setFindOpen(false);
          }}
        />
        </div>
        </div>

        <div
          className={cn(
            "relative flex min-h-0 flex-1 gap-1 p-1",
            splitTabs.length
              ? state.splitAxis === "column"
                ? "flex-col"
                : "flex-col md:flex-row"
              : "",
          )}
        >
          {state.tabs.filter(tab => visibleIds.includes(tab.id) || mounted.includes(tab.id)).map(tab => {
            const order = visibleIds.indexOf(tab.id);
            const focus = () => {
              if (order >= 0 && state.focusedTabId !== tab.id) {
                update(current => ({ ...current, focusedTabId: tab.id }));
              }
            };
            return (
              <section
                key={tab.id}
                ref={node => { if (state.focusedTabId === tab.id) pageRef.current = node; }}
                hidden={order < 0}
                style={{ order }}
                className={cn("page-surface min-h-0 min-w-0 flex-1 overflow-hidden rounded-[14px]",
                  state.focusedTabId === tab.id && splitTabs.length ? "ring-2 ring-indigo-400" : "")}
                onMouseDownCapture={focus}
                onFocusCapture={focus}
              >
                {viewFor(tab)}
              </section>
            );
          })}
          {overviewOpen ? (
            <div className="absolute inset-0 z-20 overflow-auto bg-[var(--surface)]/88 p-4 backdrop-blur-xl">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-medium">Multitasking</h2>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    update((current) => ({
                      ...current,
                      splitAxis: current.splitAxis === "row" ? "column" : "row",
                    }))
                  }
                >
                  {state.splitAxis === "row" ? "Side by side" : "Stacked"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setOverviewOpen(false)}>
                  Close
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {liveTabs(state, space.id).map((tab) => (
                    <article key={tab.id} className="liquid-glass rounded-2xl p-3">
                      <p className="truncate text-sm font-medium">{tab.title}</p>
                      <p className="mt-1 truncate text-xs text-[var(--muted-ink)]">{hostOf(tab.url)}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            selectTab(tab);
                            setOverviewOpen(false);
                          }}
                        >
                          Open
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            update((current) => ({
                              ...current,
                              splitTabIds: current.splitTabIds.includes(tab.id)
                                ? current.splitTabIds
                                : [...current.splitTabIds, tab.id].slice(0, 3),
                              focusedTabId: tab.id,
                            }))
                          }
                        >
                          Add to split
                        </Button>
                      </div>
                    </article>
                  ))}
              </div>
            </div>
          ) : null}
        </div>
        </div>
      </div>

      {paletteOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--ink)]/20 px-3 pt-[14vh] backdrop-blur-[2px]">
          <button type="button" className="absolute inset-0" aria-label="Close Command Bar" onClick={() => setPaletteOpen(false)} />
          <div className="glass-panel relative z-10 w-full max-w-xl overflow-hidden rounded-[20px] text-[var(--ink)]">
            <input
              ref={paletteRef}
              value={paletteQuery}
              onChange={(event) => {
                setPaletteQuery(event.target.value);
                setPaletteIndex(0);
              }}
              onKeyDown={(event: ReactKeyboardEvent<HTMLInputElement>) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setPaletteIndex((index) => Math.min(index + 1, paletteItems.length - 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setPaletteIndex((index) => Math.max(index - 1, 0));
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  paletteItems[paletteIndex]?.run();
                }
              }}
              placeholder={`Search ${state.searchEngine} or enter a URL…`}
              className="relative z-10 h-12 w-full bg-transparent px-4 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--ink)]/40"
            />
            <ul className="relative z-10 max-h-80 overflow-auto border-t border-black/6 p-2">
              {paletteItems.map((item, index) => (
                <li key={item.id} id={"command-" + index}>
                  <button
                    type="button"
                    onMouseEnter={() => setPaletteIndex(index)}
                    onClick={() => item.run()}
                    className={cn("flex w-full items-center justify-between rounded-xl px-3 py-2 text-left", index === paletteIndex ? "bg-[var(--ink)]/6" : "hover:bg-[var(--ink)]/4")}
                  >
                    <span className="truncate text-sm">{item.label}</span>
                    <span className="ml-3 shrink-0 text-xs text-[var(--ink)]/45">{item.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {littleArc ? (
        <div className="glass-panel fixed right-4 bottom-4 z-50 flex h-[min(640px,80dvh)] w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[20px]">
          <div className="flex items-center gap-2 border-b border-white/50 px-3 py-2">
            <p className="text-sm">Little Arc</p>
            <form
              ref={littleFormRef}
              className="relative min-w-0 flex-1"
              onSubmit={(event) => {
                event.preventDefault();
                const raw =
                  littleSuggestIndex >= 0
                    ? littleSuggestions[littleSuggestIndex] ?? littleQuery
                    : littleQuery;
                const resolved = resolveInput(raw);
                if (!resolved) return;
                if (resolved.url.startsWith("arc:search?")) {
                  const query = searchQueryOf(resolved.url);
                  setLittleUrl(desktopSearchUrl(query));
                  setLittleTitle(query ? `Search · ${query}` : "Search");
                  setLittleSuggestIndex(-1);
                  return;
                }
                setLittleUrl(resolved.url);
                setLittleTitle(resolved.title);
                setLittleSuggestIndex(-1);
              }}
            >
              <input
                value={littleQuery}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  setLittleQuery(event.target.value);
                  setLittleSuggestIndex(-1);
                }}
                onKeyDown={(event) => {
                  const action = suggestionFromKey(event, littleSuggestions, littleSuggestIndex);
                  if (!action) return;
                  setLittleSuggestIndex(action.index);
                  if (action.pick) {
                    setLittleQuery(action.pick);
                    if (event.key !== "Tab" && event.key !== "ArrowRight") {
                      setLittleUrl(desktopSearchUrl(action.pick));
                      setLittleTitle(`Search · ${action.pick}`);
                      setLittleSuggestIndex(-1);
                    }
                  }
                }}
                placeholder={`Search ${state.searchEngine} or enter a URL…`}
                className="h-8 w-full rounded-full bg-white/55 px-3 text-sm outline-none"
              />
              <PortalSuggestionMenu
                anchorRef={littleFormRef}
                open={littleArc && littleSuggestions.length > 0}
                id="little-arc-suggestions"
                query={littleQuery}
                suggestions={littleSuggestions}
                activeIndex={littleSuggestIndex}
                onActive={setLittleSuggestIndex}
                onPick={(suggestion) => {
                  setLittleQuery(suggestion);
                  setLittleUrl(desktopSearchUrl(suggestion));
                  setLittleTitle(`Search · ${suggestion}`);
                  setLittleSuggestIndex(-1);
                }}
              />
            </form>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                update((current) => {
                  const tab = createTab(current.activeSpaceId, littleUrl, littleTitle);
                  return {
                    ...current,
                    tabs: [...current.tabs, tab],
                    activeTabId: tab.id,
                    focusedTabId: tab.id,
                  };
                });
                setLittleArc(false);
              }}
            >
              Open
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="Close Little Arc" onClick={() => setLittleArc(false)}>
              <X />
            </Button>
          </div>
          <div className="min-h-0 flex-1">
            <PageView
              tab={{ ...createTab(space.id, littleUrl, littleTitle), id: "little-arc" }}
              {...shared}
              partition={`persist:open-arc-${activeProfileId()}`}
              guestHidden={overlayCover}
              boostCss={boostForUrl(state.boosts, littleUrl)}
              onGuestNavigate={(url) => {
                setLittleUrl(url);
              }}
              onGuestTitle={(title) => setLittleTitle(title)}
              onOpen={(url, title) => {
                setLittleUrl(url);
                setLittleTitle(title || titleForUrl(url));
              }}
              onSearch={(query) => {
                setLittleUrl(desktopSearchUrl(query));
                setLittleTitle(`Search · ${query}`);
              }}
            />
          </div>
        </div>
      ) : null}

      {peek ? (
        <div className="glass-panel fixed inset-y-8 right-4 z-50 flex w-[min(520px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[20px]">
          <div className="flex items-center justify-between border-b border-white/50 px-3 py-2 text-[var(--ink)]">
            <p className="truncate text-sm">Peek · {peek.title}</p>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  go(peek.url, peek.title);
                  setPeek(null);
                }}
              >
                Open
              </Button>
              <Button size="icon-sm" variant="ghost" aria-label="Close Peek" onClick={() => setPeek(null)}>
                <X />
              </Button>
            </div>
          </div>
          <div className="min-h-0 flex-1">
            <PageView
              tab={{ ...createTab(space.id, peek.url, peek.title), id: "peek" }}
              {...shared}
              partition={`persist:open-arc-${activeProfileId()}`}
              guestHidden={overlayCover}
              boostCss={boostForUrl(state.boosts, peek.url)}
              onGuestNavigate={(url) => setPeek((current) => (current ? { ...current, url } : current))}
              onGuestTitle={(title) => setPeek((current) => (current ? { ...current, title } : current))}
              onOpen={(url, title) => setPeek({ url, title: title || titleForUrl(url) })}
              onSearch={(query) => setPeek({ url: desktopSearchUrl(query), title: `Search · ${query}` })}
            />
          </div>
        </div>
      ) : null}

      {notice ? (
        <div className="glass-panel fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2 text-sm text-[var(--ink)]">
          <p>{notice}</p>
          {undoState ? (
            <button
              type="button"
              className="font-medium"
              onClick={() => {
                const previous = undoState;
                setUndoState(null);
                writeBrowserState(() => previous);
                setNotice(null);
              }}
            >
              Undo
            </button>
          ) : null}
          <button type="button" className="text-[var(--ink)]/50" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </div>
      ) : null}

      <ThemeDialog
        open={themeOpen}
        space={space}
        appearance={state.appearance}
        uiFont={state.uiFont}
        pageFont={state.pageFont}
        pageFontSize={state.pageFontSize}
        onOpenChange={setThemeOpen}
        onAppearance={(appearance) => update((current) => ({ ...current, appearance }))}
        onFonts={(patch) => update((current) => ({ ...current, ...patch }))}
        onSpace={(patch) =>
          update((current) => ({
            ...current,
            spaces: current.spaces.map((item) => {
              if (item.id !== current.activeSpaceId) return item;
              const colors = patch.colors ?? item.colors;
              return { ...item, ...patch, colors, tint: colors[0] ?? item.tint };
            }),
          }))
        }
        onReset={() =>
          update((current) => {
            const index = current.spaces.findIndex((item) => item.id === current.activeSpaceId);
            const active = current.spaces[index];
            const look =
              active?.name === "Home"
                ? { tint: "#ff9a4d", colors: ["#ff9a4d", "#c46ad4", "#2a62e0"], intensity: 1, grain: 0.18 }
                : active?.name === "Work"
                  ? { tint: "#f0e3a0", colors: ["#f0e3a0", "#e2c56a"], intensity: 0.82, grain: 0.1 }
                  : active?.name === "Evening"
                    ? { tint: "#6d74d6", colors: ["#6d74d6", "#2c3278"], intensity: 0.9, grain: 0.14 }
                    : nextSpaceLook(Math.max(0, index));
            return {
              ...current,
              spaces: current.spaces.map((item) =>
                item.id === current.activeSpaceId
                  ? { ...item, tint: look.tint, colors: look.colors, intensity: look.intensity, grain: look.grain }
                  : item,
              ),
            };
          })
        }
      />

      {captureOpen ? (
        <CaptureDialog
          key={focused.id}
          open={captureOpen}
          title={focused.title}
          embedded={embedded}
          pageContentsId={webFrameContentsId(focused.id)}
          pageRef={pageRef}
          windowRef={windowRef}
          onOpenChange={setCaptureOpen}
        />
      ) : null}

      <Dialog open={settings} onOpenChange={setSettings}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Search settings</DialogTitle>
            <DialogDescription>These preferences apply to this profile.</DialogDescription>
          </DialogHeader>
          <label className="flex items-center justify-between text-sm">
            Default search engine
            <select className="rounded-lg border px-3 py-2" value={state.searchEngine}
              onChange={event => {
                const searchEngine = event.target.value as BrowserState["searchEngine"];
                update(current => ({ ...current, searchEngine }));
              }}>
              <option>Google</option><option>DuckDuckGo</option><option>Bing</option>
            </select>
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={state.onlineSuggestions} onChange={() =>
              update(current => ({ ...current, onlineSuggestions: !current.onlineSuggestions }))} />
            Send text to Google for suggestions as you type
          </label>
          <Button onClick={() => setSettings(false)}>Done</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={!!nameDialog} onOpenChange={open => { if (!open) setNameDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New {nameDialog}</DialogTitle>
            <DialogDescription>{nameDialog === "profile" ? "Profiles have separate tabs and site data." : "Drag tabs into this folder to group them."}</DialogDescription>
          </DialogHeader>
          <form className="flex gap-2" onSubmit={event => {
            event.preventDefault();
            const name = nameDraft.trim();
            if (!name) return;
            if (nameDialog === "profile") {
              addProfile(name);
              window.location.reload();
            } else {
              update(current => ({ ...current, folders: [...current.folders,
                { id: uid("folder"), spaceId: current.activeSpaceId, name }] }));
            }
            setNameDialog(null);
          }}>
            <Input autoFocus aria-label="Name" value={nameDraft} maxLength={60} onChange={event => setNameDraft(event.target.value)} />
            <Button type="submit" disabled={!nameDraft.trim()}>Create</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent className="max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Keyboard</DialogTitle>
            <DialogDescription>Open Arc keeps the Command Bar one shortcut away.</DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 text-sm">
            {[
              [apple ? "⌘T" : "Ctrl+T", "Command Bar"],
              [apple ? "⌘K" : "Ctrl+K", "Command Bar in current tab"],
              ["Ctrl+Tab", "Next tab"],
              [apple ? "⌘L" : "Ctrl+L", "Address"],
              [apple ? "⌘F" : "Ctrl+F", "Find in page"],
              [apple ? "⌘⇧F" : "Ctrl+Shift+F", "Hide toolbar"],
              [apple ? "⌘+" : "Ctrl++", "Zoom in"],
              [apple ? "⌘S" : "Ctrl+S", "Sidebar"],
              [apple ? "⌘W" : "Ctrl+W", "Close tab"],
              [apple ? "⌘⇧T" : "Ctrl+Shift+T", "Reopen tab"],
              [apple ? "⌘\\" : "Ctrl+\\", "Split view"],
              [apple ? "⌘⇧N" : "Ctrl+Shift+N", "Little Arc"],
              [apple ? "⌘⇧C" : "Ctrl+Shift+C", "Copy URL"],
              [apple ? "⌘⇧S" : "Ctrl+Shift+S", "Screenshot"],
              [apple ? "⌘1–9" : "Ctrl+1–9", "Switch Space"],
              ["?", "This list"],
            ].map(([keys, label]) => (
              <li key={keys} className="flex justify-between">
                <span>{label}</span>
                <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{keys}</kbd>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>

      <Dialog open={spaceDialog} onOpenChange={setSpaceDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Space</DialogTitle>
            <DialogDescription>Each Space keeps its own Favorites, pins, and Today tabs.</DialogDescription>
          </DialogHeader>
          <Input value={spaceName} onChange={(event) => setSpaceName(event.target.value)} placeholder="Research" />
          <DialogFooter>
            <Button
              onClick={() => {
                const name = spaceName.trim();
                if (!name) return;
                update((current) => {
                  const look = nextSpaceLook(current.spaces.length);
                  const id = uid("space");
                  const tab = createTab(id);
                  return {
                    ...current,
                    spaces: [...current.spaces, { id, name, icon: look.icon, tint: look.tint, colors: look.colors, intensity: look.intensity, grain: look.grain }],
                    tabs: [...current.tabs, tab],
                    activeSpaceId: id,
                    activeTabId: tab.id,
                    focusedTabId: tab.id,
                    splitTabIds: [],
                  };
                });
                setSpaceDialog(false);
              }}
            >
              Create Space
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(renameTabId)} onOpenChange={(open) => { if (!open) setRenameTabId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename tab</DialogTitle>
            <DialogDescription>The new name stays on this tab.</DialogDescription>
          </DialogHeader>
          <Input value={renameValue} onChange={(event) => setRenameValue(event.target.value)} />
          <DialogFooter>
            <Button
              onClick={() => {
                const title = renameValue.trim();
                if (!title || !renameTabId) return;
                update((current) => ({
                  ...current,
                  tabs: current.tabs.map((tab) => (tab.id === renameTabId ? { ...tab, title } : tab)),
                }));
                setRenameTabId(null);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </div>
  );
}
