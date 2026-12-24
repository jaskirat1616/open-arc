export function isDesktopBrowser() {
  return typeof window !== "undefined" && Boolean(window.openArc?.desktop);
}

import { googleSearchUrl } from "@/lib/search";
import { getBrowserSnapshot } from "@/lib/lumen";

export function desktopSearchUrl(query: string) {
  const engine = getBrowserSnapshot()?.searchEngine;
  const q = encodeURIComponent(query.trim());
  if (engine === "DuckDuckGo") return "https://duckduckgo.com/?q=" + q;
  if (engine === "Bing") return "https://www.bing.com/search?q=" + q;
  return googleSearchUrl(query);
}

export function pngBlob(bytes: Uint8Array) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: "image/png" });
}
