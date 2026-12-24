"use client";

import { useEffect, useRef, useState } from "react";

type GuestView = HTMLElement & {
  src: string;
  loadURL: (url: string) => Promise<void>;
  getURL: () => string;
  canGoBack: () => boolean;
  canGoForward: () => boolean;
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  insertCSS: (css: string) => Promise<string>;
  getWebContentsId: () => number;
};

const frames = new Map<string, GuestView>();

export function controlWebFrame(tabId: string, action: "back" | "forward" | "reload") {
  const frame = frames.get(tabId);
  if (!frame) return false;
  try {
    if (action === "back") {
      if (!frame.canGoBack()) return false;
      frame.goBack();
      return true;
    }
    if (action === "forward") {
      if (!frame.canGoForward()) return false;
      frame.goForward();
      return true;
    }
    frame.reload();
    return true;
  } catch {
    return false;
  }
}

export function webFrameContentsId(tabId: string) {
  const frame = frames.get(tabId);
  if (!frame) return null;
  try {
    return frame.getWebContentsId();
  } catch {
    return null;
  }
}

export function WebFrame({
  tabId,
  url,
  partition,
  boostCss,
  hidden,
  onNavigate,
  onTitle,
  onHistory,
}: {
  tabId: string;
  url: string;
  partition: string;
  boostCss: string;
  hidden: boolean;
  onNavigate: (url: string) => void;
  onTitle: (title: string) => void;
  onHistory: (state: { back: boolean; forward: boolean }) => void;
}) {
  const ref = useRef<GuestView | null>(null);
  const urlRef = useRef(url);
  const loadedUrl = useRef(url);
  const [initialUrl] = useState(url);
  const boostRef = useRef(boostCss);
  const navigateRef = useRef(onNavigate);
  const titleRef = useRef(onTitle);
  const historyRef = useRef(onHistory);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    urlRef.current = url;
    boostRef.current = boostCss;
    navigateRef.current = onNavigate;
    titleRef.current = onTitle;
    historyRef.current = onHistory;
  }, [url, boostCss, onNavigate, onTitle, onHistory]);

  useEffect(() => {
    const view = ref.current;
    if (!view) return;

    frames.set(tabId, view);

    const reportHistory = () => {
      try {
        historyRef.current({ back: view.canGoBack(), forward: view.canGoForward() });
      } catch {
        historyRef.current({ back: false, forward: false });
      }
    };

    const applyBoost = () => {
      const css = boostRef.current.trim();
      if (!css) return;
      void view.insertCSS(css).catch(() => undefined);
    };

    const onReady = () => {
      setStatus(current => current === "error" ? current : "ready");

      applyBoost();
      reportHistory();
    };

    const onNavigateEvent = (event: Event) => {
      if ((event as Event & { isMainFrame?: boolean }).isMainFrame === false) return;
      const next = (event as Event & { url?: string }).url || view.getURL();
      if (next && next !== "about:blank") {
        loadedUrl.current = next;
        navigateRef.current(next);
      }
      reportHistory();
    };

    const onTitleEvent = (event: Event) => {
      const title = (event as Event & { title?: string }).title?.trim();
      if (title) titleRef.current(title);
    };

    const onFail = (event: Event) => {
      const detail = event as Event & { errorCode?: number; errorDescription?: string; validatedURL?: string };
      if (detail.errorCode === -3 || (event as Event & { isMainFrame?: boolean }).isMainFrame === false) return;
      setStatus("error");
      setError(detail.errorDescription || "This page could not be opened.");
    };

    const onStart = () => setStatus("loading");
    const onStop = () => {
      setStatus((current) => (current === "error" ? current : "ready"));
      reportHistory();
    };

    view.addEventListener("dom-ready", onReady);
    view.addEventListener("did-navigate", onNavigateEvent);
    view.addEventListener("did-navigate-in-page", onNavigateEvent);
    view.addEventListener("page-title-updated", onTitleEvent);
    view.addEventListener("did-fail-load", onFail);
    view.addEventListener("did-start-loading", onStart);
    view.addEventListener("did-stop-loading", onStop);

    return () => {
      frames.delete(tabId);
      view.removeEventListener("dom-ready", onReady);
      view.removeEventListener("did-navigate", onNavigateEvent);
      view.removeEventListener("did-navigate-in-page", onNavigateEvent);
      view.removeEventListener("page-title-updated", onTitleEvent);
      view.removeEventListener("did-fail-load", onFail);
      view.removeEventListener("did-start-loading", onStart);
      view.removeEventListener("did-stop-loading", onStop);
    };
  }, [tabId]);

  useEffect(() => {
    const view = ref.current;
    if (!view) return;
    let current = "";
    try {
      current = view.getURL();
    } catch {
      return;
    }
    if (!current || current === "about:blank") {
      loadedUrl.current = url;
      view.setAttribute("src", url);
      return;
    }
    if (loadedUrl.current === url || current === url) {
      loadedUrl.current = url;
      return;
    }
    loadedUrl.current = url;
    void view.loadURL(url).catch(() => undefined);
  }, [url]);

  useEffect(() => {
    const ignoreAbort = (event: PromiseRejectionEvent) => {
      const message = event.reason instanceof Error ? event.reason.message : String(event.reason ?? "");
      if (message.includes("(-3)") || message.includes("ERR_ABORTED")) event.preventDefault();
    };
    window.addEventListener("unhandledrejection", ignoreAbort);
    return () => window.removeEventListener("unhandledrejection", ignoreAbort);
  }, []);

  useEffect(() => {
    const view = ref.current;
    if (!view || !boostCss.trim()) return;
    void view.insertCSS(boostCss).catch(() => undefined);
  }, [boostCss]);

  return (
    <div className="relative h-full w-full bg-white">
      <webview
        ref={(node) => {
          ref.current = node as GuestView | null;
        }}
        className="open-arc-guest"
        data-hidden={hidden ? "true" : "false"}
        partition={partition}
        src={initialUrl}
      />
      {status === "loading" ? (
        <div className="load-track pointer-events-none absolute inset-x-0 top-0">
          <div className="load-bar" />
        </div>
      ) : null}
      {status === "error" ? (
        <div className="absolute inset-0 grid place-items-center bg-white px-6 text-center text-[#1c1c1e]">
          <div>
            <p className="text-base font-medium">This page did not load</p>
            <p className="mt-2 text-sm text-black/55">{error}</p>
            <button
              type="button"
              className="mt-4 rounded-full bg-[#1c1c1e] px-3 py-1.5 text-sm text-white"
              onClick={() => controlWebFrame(tabId, "reload")}
            >
              Try again
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
