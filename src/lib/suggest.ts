export function suggestionsFromGoogle(payload: unknown): string[] {
  if (!Array.isArray(payload) || !Array.isArray(payload[1])) return [];
  const seen = new Set<string>();
  const suggestions: string[] = [];
  for (const item of payload[1]) {
    if (typeof item !== "string") continue;
    const value = item.trim();
    const key = value.toLowerCase();
    if (!value || seen.has(key)) continue;
    seen.add(key);
    suggestions.push(value);
    if (suggestions.length >= 10) break;
  }
  return suggestions;
}
