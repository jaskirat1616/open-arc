"use client";

import { useState } from "react";
import {
  Accessibility, ArrowUpRight, Blocks, Check, CircleDot, Clipboard, Component, Contrast,
  Fingerprint, Grid2x2, Layers, Palette, Search, Shapes, Spline, Type, X,
} from "lucide-react";

const resources = [
  ["Lucide", "Icons", "Consistent, lightweight line icons.", "https://lucide.dev/icons/", Shapes, "#17645b", "#d9eee7"],
  ["Radix Colors", "Color", "Accessible color scales for light and dark UI.", "https://www.radix-ui.com/colors", Palette, "#824430", "#fae3ce"],
  ["Google Fonts", "Type", "Explore open-source type families.", "https://fonts.google.com/", Type, "#4e5296", "#e1e5ff"],
  ["shadcn/ui", "Components", "Customizable React components.", "https://ui.shadcn.com/docs/components", Layers, "#333947", "#e2e6eb"],
  ["Motion", "Motion", "Transitions, gestures and spring physics.", "https://motion.dev/docs", Spline, "#685014", "#f8edb7"],
  ["WAI patterns", "Accessibility", "Keyboard behavior for interactive widgets.", "https://www.w3.org/WAI/ARIA/apg/patterns/", Accessibility, "#24628c", "#d7eef8"],
  ["Base UI", "Components", "Unstyled React primitives.", "https://base-ui.com/", Blocks, "#67439b", "#eee3fd"],
  ["Material Symbols", "Icons", "Variable icons with adjustable stroke weight.", "https://fonts.google.com/icons", Grid2x2, "#3c6730", "#e4f1d8"],
  ["WebAIM", "Accessibility", "Check foreground and background contrast.", "https://webaim.org/resources/contrastchecker/", Contrast, "#74425f", "#f5deed"],
  ["Open Props", "Color", "CSS tokens for colors, shadows and more.", "https://open-props.style/", CircleDot, "#17645b", "#d9eee7"],
  ["MDN typography", "Type", "Web typography and text styling guides.", "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Text_styling", Fingerprint, "#824430", "#fae3ce"],
  ["React Aria", "Components", "Accessible behavior for React interfaces.", "https://react-spectrum.adobe.com/react-aria/", Component, "#4e5296", "#e1e5ff"],
] as const;

const categories = ["All", ...new Set(resources.map(item => item[1]))];

export function Resources({ onOpen }: { onOpen: (url: string) => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const visible = resources.filter(([name, group, detail]) =>
    (category === "All" || category === group) &&
    [name, group, detail].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const chosen = selected.length ? resources.filter(([name]) => selected.includes(name)) : visible;
  async function copy() {
    const lines = chosen.map(([name, group, detail, url]) => `- [${name}](${url}) (${group}) — ${detail}`);
    try {
      await navigator.clipboard.writeText(["Use these UI references when designing the interface.", ...lines].join("\n"));
      setMessage(`Copied ${chosen.length} ${chosen.length === 1 ? "link" : "links"}`);
    } catch { setMessage("Clipboard unavailable"); }
  }
  return (
    <div className="resources">
      <div className="resource-intro">
        <div>
          <h1>UI resources</h1>
          <p>Select references to share with your design team or AI agent.</p>
        </div>
        <button className="copy-resources" disabled={!chosen.length} onClick={copy}>
          {message.startsWith("Copied") ? <Check size={16}/> : <Clipboard size={16}/>}
          <span role="status">{message || "Copy for agent"}</span>
          {selected.length > 0 && !message && <span>{selected.length}</span>}
        </button>
      </div>
      <label className="resource-search">
        <Search size={17}/>
        <input value={query} placeholder="Search resources" onChange={event => { setMessage(""); setQuery(event.target.value); }}/>
      </label>
      <div className="resource-categories">
        {categories.map(name => <button key={name} aria-pressed={name === category}
          onClick={() => { setMessage(""); setCategory(name); }}>{name}</button>)}
        {selected.length > 0 && <button onClick={() => { setMessage(""); setSelected([]); }}><X size={14}/> Clear</button>}
      </div>
      <div className="resource-grid">
        {visible.map(([name, , detail, url, Icon, ink, tint]) => (
          <article key={name} data-selected={selected.includes(name)}>
            <button className="resource-check" aria-label={`Select ${name}`} aria-pressed={selected.includes(name)}
              onClick={() => {
                setMessage("");
                setSelected(current => current.includes(name) ? current.filter(item => item !== name) : [...current, name]);
              }}>
              {selected.includes(name) && <Check size={13}/>}
            </button>
            <button className="resource-open" title={url} onClick={() => onOpen(url)}>
              <span className="resource-symbol" style={{ background: tint, color: ink }}><Icon size={21}/></span>
              <strong>{name} <ArrowUpRight size={14}/></strong>
              <span>{detail}</span>
            </button>
          </article>
        ))}
      </div>
      {!visible.length && <p>No resources match. Try a different category or search.</p>}
    </div>
  );
}
