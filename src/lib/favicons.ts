import { useSyncExternalStore } from "react";

// Keep a small in-memory cache. Never send the browsing history to an icon lookup service.
const icons = new Map<string, string>();
const subscribers = new Set<() => void>();
function subscribe(listener: () => void) {
  subscribers.add(listener);
  return () => { subscribers.delete(listener); };
}

function origin(url: string) {
  try { return new URL(url).origin; } catch { return ""; }
}

export function useSiteIcon(url: string) {
  const site = origin(url);
  return useSyncExternalStore(subscribe, () => icons.get(site), () => undefined);
}

export function rememberIcon(url: string, png: unknown) {
  const site = origin(url);
  if (!site || site === "null" || typeof png !== "string" || png.length > 16000 ||
      !/^data:image\/png;base64,[a-z0-9+/=]+$/i.test(png) || png === icons.get(site)) return;
  if (icons.size >= 400) icons.delete(icons.keys().next().value!);
  icons.set(site, png);
  subscribers.forEach(callback => callback());
}
