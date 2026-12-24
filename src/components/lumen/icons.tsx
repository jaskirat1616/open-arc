import type { ReactNode } from "react";
import { useSiteIcon } from "@/lib/favicons";
import { Boxes } from "lucide-react";
import { cn } from "@/lib/utils";

function Glyph({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("glyph", className)} aria-hidden>
      {children}
    </span>
  );
}

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="block size-full"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export function FolderIcon() {
  return (
    <Glyph>
      <Svg>
        <path d="M3.5 7.5h5.2l1.6 1.8H20.5v9.2a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z" />
      </Svg>
    </Glyph>
  );
}

export function SpaceIcon({ name }: { name: string }) {
  if (name === "Work") {
    return (
      <Glyph>
        <Svg>
          <rect x="4" y="8" width="16" height="11" rx="1.6" />
          <path d="M9 8V6.6A1.6 1.6 0 0 1 10.6 5h2.8A1.6 1.6 0 0 1 15 6.6V8" />
        </Svg>
      </Glyph>
    );
  }
  if (name === "Evening") {
    return (
      <Glyph>
        <Svg>
          <path d="M15.2 5.2A7 7 0 1 0 18.8 16 6.2 6.2 0 0 1 15.2 5.2z" />
        </Svg>
      </Glyph>
    );
  }
  return (
    <Glyph>
      <Svg>
        <path d="M4.5 11.2 12 5l7.5 6.2" />
        <path d="M7 10.6V19h10v-8.4" />
      </Svg>
    </Glyph>
  );
}

export function ProfileIcon() {
  return (
    <Glyph>
      <Svg>
        <circle cx="12" cy="8.2" r="3.1" />
        <path d="M5.4 19c1.1-3.2 3.4-4.8 6.6-4.8s5.5 1.6 6.6 4.8" />
      </Svg>
    </Glyph>
  );
}

export function ActionIcon({
  kind,
}: {
  kind: "new" | "search" | "library" | "archive" | "jam" | "stage" | "settings" | "plus" | "boost";
}) {
  return (
    <Glyph>
      <Svg>
        {kind === "new" ? (
          <>
            <rect x="5" y="4.5" width="14" height="15" rx="1.8" />
            <path d="M8.5 9h7M8.5 12.5h5" />
          </>
        ) : null}
        {kind === "search" ? (
          <>
            <circle cx="11" cy="11" r="5.2" />
            <path d="m15.2 15.2 4 4" />
          </>
        ) : null}
        {kind === "library" ? (
          <>
            <path d="M5 6.5h4.2v12H5zM10.4 6.5H14v12h-3.6zM15.2 7.2 19 6.4v12l-3.8.8z" />
          </>
        ) : null}
        {kind === "archive" ? (
          <>
            <path d="M4.5 8.5h15v10.2a1.4 1.4 0 0 1-1.4 1.4H5.9a1.4 1.4 0 0 1-1.4-1.4z" />
            <path d="M4 5.5h16v3H4zM9.5 13h5" />
          </>
        ) : null}
        {kind === "jam" ? (
          <>
            <path d="M5 16.5c2.2-6 4.2-8.8 6.4-8.8 1.6 0 2.2 1.6 3.4 1.6 1.4 0 2.4-1.8 4.2-1.8" />
            <circle cx="8.2" cy="17.4" r="1.3" />
          </>
        ) : null}
        {kind === "stage" ? (
          <>
            <rect x="3.8" y="6" width="10.4" height="8.2" rx="1.3" />
            <rect x="9.6" y="9.6" width="10.6" height="8.4" rx="1.3" />
          </>
        ) : null}
        {kind === "boost" ? (
          <path d="M5 18.5 14.2 6.4l2.6 1.8L7.6 20.2zM14.6 6.2 18.4 4l1.2 1.8-3.8 2.2z" />
        ) : null}
        {kind === "settings" ? (
          <>
            <circle cx="12" cy="12" r="2.6" />
            <path d="M12 4.4v2M12 17.6v2M4.4 12h2M17.6 12h2M6.6 6.6l1.4 1.4M16 16l1.4 1.4M17.4 6.6 16 8M8 16l-1.4 1.4" />
          </>
        ) : null}
        {kind === "plus" ? <path d="M12 6.5v11M6.5 12h11" /> : null}
      </Svg>
    </Glyph>
  );
}

function safeHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function SiteIcon({ url, title }: { url: string; title: string }) {
  const icon = useSiteIcon(url);
  if (icon) return <span aria-hidden className="site-favicon" style={{ backgroundImage: `url("${icon}")` }}/>;
  if (url === "arc:resources") return <Boxes className="size-4 shrink-0" />;
  if (url === "arc:new") return <ActionIcon kind="new" />;
  if (url.startsWith("arc:search")) return <ActionIcon kind="search" />;
  if (url === "arc:library") return <ActionIcon kind="library" />;
  if (url === "arc:archive") return <ActionIcon kind="archive" />;
  if (url === "arc:easels") return <ActionIcon kind="jam" />;
  if (url === "arc:history") return <ActionIcon kind="search" />;
  if (url === "arc:boosts") return <ActionIcon kind="boost" />;
  if (url === "arc:notes") {
    return (
      <Glyph>
        <Svg>
          <path d="M7 4.8h7.2L17.8 8.4V19a1.4 1.4 0 0 1-1.4 1.4H7A1.4 1.4 0 0 1 5.6 19V6.2A1.4 1.4 0 0 1 7 4.8z" />
          <path d="M14 4.8V8.6h3.6M8.6 12h6.4M8.6 15.2h4.6" />
        </Svg>
      </Glyph>
    );
  }
  if (url.startsWith("arc:")) {
    return (
      <Glyph>
        <Svg>
          <circle cx="12" cy="12" r="7.2" />
          <path d="M12 8.4v7.2M8.4 12h7.2" />
        </Svg>
      </Glyph>
    );
  }

  const host = safeHost(url);
  if (host === "wikipedia.org" || host.endsWith(".wikipedia.org")) {
    return <span aria-hidden className="site-letter font-serif">W</span>;
  }
  if (host === "github.com") {
    return <span aria-hidden className="site-letter github-mark">GH</span>;
  }
  if (host === "youtube.com" || host.endsWith(".youtube.com")) return (
    <svg viewBox="0 0 24 18" aria-hidden className="size-4 shrink-0"><rect width="24" height="18" rx="5" fill="#fa0035"/><path d="M10 5v8l7-4z" fill="white"/></svg>
  );
  const hue = Array.from(host).reduce((v, c) => (v * 31 + c.charCodeAt(0)) % 360, 0);
  return <span aria-hidden className="site-letter" style={{ background: `hsl(${hue} 48% 39%)`, color: "white", fontSize: 11 }}>
    {(host || title).slice(0, 1).toUpperCase()}
  </span>;
}
