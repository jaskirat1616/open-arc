"use client";

import { rememberIcon } from "@/lib/favicons";
import { useEffect, useRef, useState } from "react";

type GuestView = HTMLElement & {
  src: string;
  loadURL: (url: string) => Promise<void>;
  getURL: () => string;
  executeJavaScript: (code: string) => Promise<unknown>;
  removeInsertedCSS: (key: string) => Promise<void>;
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

  const loadedUrl = useRef(url);
  const [initialUrl] = useState(url);
  const [documentId, setDocumentId] = useState(0);
  const navigateRef = useRef(onNavigate);
  const titleRef = useRef(onTitle);
  const historyRef = useRef(onHistory);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {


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

    // Decode inside the sandboxed page, with its own CSP, cookie jar and CORS
    // rules. Only a bounded PNG can ever reach the browser toolbar.
    const onIcon = async (event: Event) => {
      const urls = (event as Event & { favicons?: string[] }).favicons ?? [];
      const page = view.getURL();
      for (const candidate of urls.slice(0, 3)) {
        if (candidate.length > 32768 || !/^(https?:|data:image\/)/i.test(candidate)) continue;
        try {
          const png = await view.executeJavaScript(`(async () => {
            const image = new Image();
            image.crossOrigin = "anonymous";
            image.referrerPolicy = "no-referrer";
            image.src = ${JSON.stringify(candidate)};
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 32;
            canvas.getContext("2d").drawImage(image, 0, 0, 32, 32);
            return canvas.toDataURL("image/png");
          })()`);
          if (view.isConnected && view.getURL() === page) rememberIcon(page, png);
          return;
        } catch { /* Some sites serve icons that forbid cross-origin use. */ }
      }
    };

    const onReady = () => {
      setStatus(current => current === "error" ? current : "ready");

      setDocumentId(id => id + 1);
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

    view.addEventListener("page-favicon-updated", onIcon);
    view.addEventListener("dom-ready", onReady);
    view.addEventListener("did-navigate", onNavigateEvent);
    view.addEventListener("did-navigate-in-page", onNavigateEvent);
    view.addEventListener("page-title-updated", onTitleEvent);
    view.addEventListener("did-fail-load", onFail);
    view.addEventListener("did-start-loading", onStart);
    view.addEventListener("did-stop-loading", onStop);

    return () => {
      frames.delete(tabId);
      view.removeEventListener("page-favicon-updated", onIcon);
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
    const view = ref.current;
    if (!view || !documentId || !boostCss.trim() || view.getURL() !== url) return;
    const injected = view.insertCSS(boostCss).catch(() => null);
    return () => {
      void injected.then(key => {
        if (key && view.isConnected) return view.removeInsertedCSS(key);
      }).catch(() => undefined);
    };
  }, [boostCss, documentId, url]);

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
