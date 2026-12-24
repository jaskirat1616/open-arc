export function googleSearchUrl(query: string) {
  return `https://www.google.com/search?q=${encodeURIComponent(query.trim())}`;
}

export function looksLikeAddress(value: string) {
  const text = value.trim();
  if (!text) return false;
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(text)) return true;
  if (text.includes(" ")) return false;
  if (/^localhost(:\d+)?(\/|$)/i.test(text)) return true;
  return /^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/i.test(text);
}

export async function fetchGoogleSuggestions(
  query: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const q = query.trim();
  if (!q || looksLikeAddress(q)) return [];
  if (signal?.aborted || !window.openArc) return [];
  const items = await window.openArc.suggest(q);
  return signal?.aborted ? [] : items;
}
