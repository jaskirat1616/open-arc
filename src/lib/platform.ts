export function isApplePlatform() {
  if (typeof navigator === "undefined") return false;
  const platform = navigator.platform || "";
  const agent = navigator.userAgent || "";
  return /Mac|iPhone|iPad|iPod/.test(platform) || /Mac OS X|iPhone|iPad/.test(agent);
}

export function modLabel() {
  return isApplePlatform() ? "⌘" : "Ctrl";
}

export function shortcutLabel(keys: string) {
  const mod = modLabel();
  return keys.replaceAll("Mod", mod).replaceAll("Shift", isApplePlatform() ? "⇧" : "Shift");
}
