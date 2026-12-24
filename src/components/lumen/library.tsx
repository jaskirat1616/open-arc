"use client";

import { useEffect, useRef, useState } from "react";
import { SiteIcon } from "@/components/lumen/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  formatWhen,
  uid,
  type Boost,
  type Easel,
  type JamStroke,
  type NoteDoc,
  type Tab,
} from "@/lib/lumen";

export function ArchiveView({
  tabs,
  archiveAfterHours = 12,
  onRestore,
  onOpen,
  onArchiveHours,
}: {
  tabs: Tab[];
  archiveAfterHours?: number;
  onRestore: (tabId: string) => void;
  onOpen: (url: string, title?: string) => void;
  onArchiveHours?: (hours: number) => void;
}) {
  return (
    <div className="paper reading-page h-full overflow-auto">
      <div className="mx-auto w-full max-w-2xl px-5 py-8">
        <h1 className="font-heading text-3xl">Archive</h1>
        <p className="paper-muted mt-2 text-sm">
          Today tabs move here after they sit unused. Pinned tabs and Favorites stay put. Restore any archived tab.
        </p>
        {onArchiveHours ? (
          <label className="mt-4 flex items-center gap-2 text-sm">
            Archive unused Today tabs after
            <select
              className="rounded-lg border border-black/10 bg-white px-2 py-1"
              value={archiveAfterHours}
              onChange={(event) => onArchiveHours(Number(event.target.value))}
            >
              <option value={12}>12 hours</option>
              <option value={24}>24 hours</option>
              <option value={168}>7 days</option>
              <option value={0}>Never</option>
            </select>
          </label>
        ) : null}
        {tabs.length === 0 ? (
          <p className="paper-muted mt-6 text-sm">The archive is empty.</p>
        ) : (
          <ul className="mt-6 space-y-1">
            {tabs.map((tab) => (
              <li
                key={tab.id}
                className="flex items-center gap-2 rounded-xl px-2 py-2 hover:bg-white/70"
              >
                <SiteIcon url={tab.url} title={tab.title} />
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => {
                    onRestore(tab.id);
                    onOpen(tab.url, tab.title);
                  }}
                >
                  <span className="block truncate text-sm font-medium">
                    {tab.title}
                  </span>
                  <span className="paper-muted block truncate text-xs">
                    {tab.url} · {formatWhen(tab.lastActiveAt)}
                  </span>
                </button>
                <Button size="sm" variant="outline" onClick={() => onRestore(tab.id)}>
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function NotesView({
  notes,
  onChange,
}: {
  notes: NoteDoc[];
  onChange: (notes: NoteDoc[]) => void;
}) {
  const [activeId, setActiveId] = useState(notes[0]?.id ?? null);
  const active = notes.find((note) => note.id === activeId) ?? notes[0] ?? null;

  return (
    <div className="paper reading-page flex h-full min-h-0">
      <aside className="w-44 shrink-0 overflow-auto border-r border-black/6 p-3 sm:w-56">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="font-heading text-xl">Notes</h1>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const note = {
                id: uid("note"),
                title: "Untitled",
                body: "",
                updatedAt: Date.now(),
              };
              onChange([note, ...notes]);
              setActiveId(note.id);
            }}
          >
            New
          </Button>
        </div>
        {notes.length === 0 ? (
          <p className="paper-muted text-sm">No notes yet.</p>
        ) : (
          <ul className="space-y-1">
            {notes.map((note) => (
              <li key={note.id}>
                <button
                  type="button"
                  onClick={() => setActiveId(note.id)}
                  className={`w-full truncate rounded-lg px-2 py-1.5 text-left text-sm ${
                    active?.id === note.id ? "bg-white/80" : "hover:bg-white/55"
                  }`}
                >
                  {note.title || "Untitled"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
      <div className="min-w-0 flex-1 p-4">
        {active ? (
          <div className="flex h-full flex-col gap-3">
            <Input
              value={active.title}
              onChange={(event) =>
                onChange(
                  notes.map((note) =>
                    note.id === active.id
                      ? { ...note, title: event.target.value, updatedAt: Date.now() }
                      : note,
                  ),
                )
              }
            />
            <Textarea
              value={active.body}
              onChange={(event) =>
                onChange(
                  notes.map((note) =>
                    note.id === active.id
                      ? { ...note, body: event.target.value, updatedAt: Date.now() }
                      : note,
                  ),
                )
              }
              className="min-h-0 flex-1 resize-none bg-white/70"
              placeholder="Write a note"
            />
          </div>
        ) : (
          <p className="paper-muted text-sm">Create a note to start writing.</p>
        )}
      </div>
    </div>
  );
}

const STICKY_COLORS = ["#ffe08a", "#ffd0dc", "#c9e7ff", "#cfeedd"];

function drawStrokes(canvas: HTMLCanvasElement, strokes: JamStroke[]) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ratio = window.devicePixelRatio || 1;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.lineCap = "round";
  context.lineJoin = "round";
  for (const stroke of strokes) {
    if (stroke.points.length < 2) continue;
    context.strokeStyle = stroke.color;
    context.lineWidth = stroke.width;
    context.beginPath();
    context.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (const point of stroke.points.slice(1)) context.lineTo(point.x, point.y);
    context.stroke();
  }
}

export function EaselsView({
  easels,
  onChange,
}: {
  easels: Easel[];
  onChange: (easels: Easel[]) => void;
}) {
  const [activeId, setActiveId] = useState(easels[0]?.id ?? null);
  const [tool, setTool] = useState<"pen" | "sticky" | "erase">("pen");
  const [color, setColor] = useState("#1a1a1a");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const liveStroke = useRef<JamStroke | null>(null);
  const draftStrokes = useRef<JamStroke[] | null>(null);
  const active = easels.find((easel) => easel.id === activeId) ?? easels[0] ?? null;
  const strokes = active?.strokes;

  useEffect(() => {
    const canvas = canvasRef.current;
    const board = boardRef.current;
    if (!canvas || !board) return;
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = board.clientWidth * ratio;
      canvas.height = board.clientHeight * ratio;
      canvas.style.width = `${board.clientWidth}px`;
      canvas.style.height = `${board.clientHeight}px`;
      drawStrokes(canvas, strokes ?? []);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(board);
    return () => observer.disconnect();
  }, [strokes, active?.id]);

  const pointFromEvent = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-transparent text-[var(--ink)]">
      <div className="flex flex-wrap items-center gap-2 border-b border-black/6 px-4 py-3">
        <h1 className="text-xl font-medium">Jam board</h1>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            const easel = { id: uid("easel"), title: "Untitled board", cards: [], strokes: [] };
            onChange([easel, ...easels]);
            setActiveId(easel.id);
          }}
        >
          New board
        </Button>
        {(["pen", "sticky", "erase"] as const).map((item) => (
          <Button
            key={item}
            size="sm"
            variant={tool === item ? "default" : "outline"}
            onClick={() => setTool(item)}
          >
            {item === "pen" ? "Pen" : item === "sticky" ? "Sticky" : "Eraser"}
          </Button>
        ))}
        {["#1a1a1a", "#c4513a", "#2f6fed", "#2f8f62"].map((swatch) => (
          <button
            key={swatch}
            type="button"
            aria-label={`Ink ${swatch}`}
            onClick={() => setColor(swatch)}
            className={`size-6 rounded-full border ${color === swatch ? "border-[var(--ink)]" : "border-transparent"}`}
            style={{ background: swatch }}
          />
        ))}
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            if (!active) return;
            onChange(
              easels.map((easel) =>
                easel.id === active.id ? { ...easel, strokes: [] } : easel,
              ),
            );
          }}
        >
          Clear ink
        </Button>
        {easels.map((easel) => (
          <button
            key={easel.id}
            type="button"
            onClick={() => setActiveId(easel.id)}
            className={`rounded-full px-3 py-1 text-sm ${
              active?.id === easel.id ? "bg-[var(--ink)] text-[var(--surface)]" : "bg-white/60"
            }`}
          >
            {easel.title}
          </button>
        ))}
      </div>
      {active ? (
        <div
          ref={boardRef}
          className="relative min-h-0 flex-1 overflow-hidden"
          style={{
            backgroundImage: "radial-gradient(rgb(28 25 22 / 12%) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
            backgroundColor: "rgb(255 255 255 / 28%)",
          }}
          onPointerDown={(event) => {
            if (tool !== "sticky" || !active) return;
            if ((event.target as HTMLElement).closest("label,button,textarea")) return;
            const rect = event.currentTarget.getBoundingClientRect();
            const color = STICKY_COLORS[active.cards.length % STICKY_COLORS.length];
            onChange(
              easels.map((easel) =>
                easel.id === active.id
                  ? {
                      ...easel,
                      cards: [
                        ...easel.cards,
                        {
                          id: uid("card"),
                          text: "",
                          x: event.clientX - rect.left - 20,
                          y: event.clientY - rect.top - 20,
                          color,
                        },
                      ],
                    }
                  : easel,
              ),
            );
          }}
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 touch-none"
            style={{ pointerEvents: tool === "sticky" ? "none" : "auto" }}
            onPointerDown={(event) => {
              if (!active) return;
              const point = pointFromEvent(event);
              if (tool === "erase") {
                const next = (draftStrokes.current ?? active.strokes ?? []).filter(
                  (stroke) =>
                    !stroke.points.some(
                      (item) => Math.hypot(item.x - point.x, item.y - point.y) < 14,
                    ),
                );
                draftStrokes.current = next;
                const canvas = canvasRef.current;
                if (canvas) drawStrokes(canvas, next);
                event.currentTarget.setPointerCapture(event.pointerId);
                return;
              }
              liveStroke.current = {
                id: uid("stroke"),
                color,
                width: 3,
                points: [point],
              };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              const canvas = canvasRef.current;
              if (!canvas) return;
              if (tool === "erase" && event.buttons === 1 && active) {
                const point = pointFromEvent(event);
                const source = draftStrokes.current ?? active.strokes ?? [];
                const next = source.filter(
                  (stroke) =>
                    !stroke.points.some(
                      (item) => Math.hypot(item.x - point.x, item.y - point.y) < 14,
                    ),
                );
                if (next.length !== source.length) {
                  draftStrokes.current = next;
                  drawStrokes(canvas, next);
                }
                return;
              }
              if (!liveStroke.current) return;
              const point = pointFromEvent(event);
              const previous = liveStroke.current.points[liveStroke.current.points.length - 1];
              liveStroke.current.points.push(point);
              const context = canvas.getContext("2d");
              if (!context || !previous) return;
              const ratio = window.devicePixelRatio || 1;
              context.setTransform(ratio, 0, 0, ratio, 0, 0);
              context.lineCap = "round";
              context.lineJoin = "round";
              context.strokeStyle = liveStroke.current.color;
              context.lineWidth = liveStroke.current.width;
              context.beginPath();
              context.moveTo(previous.x, previous.y);
              context.lineTo(point.x, point.y);
              context.stroke();
            }}
            onPointerUp={() => {
              if (!active) return;
              if (draftStrokes.current) {
                const next = draftStrokes.current;
                draftStrokes.current = null;
                onChange(
                  easels.map((easel) =>
                    easel.id === active.id ? { ...easel, strokes: next } : easel,
                  ),
                );
                return;
              }
              if (!liveStroke.current) return;
              const stroke = liveStroke.current;
              liveStroke.current = null;
              onChange(
                easels.map((easel) =>
                  easel.id === active.id
                    ? { ...easel, strokes: [...(easel.strokes ?? []), stroke] }
                    : easel,
                ),
              );
            }}
          />
          {active.cards.map((card) => (
            <label
              key={card.id}
              className="absolute z-10 w-44 rounded-2xl p-3 shadow-sm"
              style={{ left: card.x, top: card.y, background: card.color ?? "#fff7d6" }}
            >
              <span className="sr-only">Easel card</span>
              <textarea
                value={card.text}
                onChange={(event) =>
                  onChange(
                    easels.map((easel) =>
                      easel.id === active.id
                        ? {
                            ...easel,
                            cards: easel.cards.map((item) =>
                              item.id === card.id
                                ? { ...item, text: event.target.value }
                                : item,
                            ),
                          }
                        : easel,
                    ),
                  )
                }
                onPointerDown={(event) => {
                  const startX = event.clientX;
                  const startY = event.clientY;
                  const originX = card.x;
                  const originY = card.y;
                  const sticky = event.currentTarget.closest("label");
                  let nextX = originX;
                  let nextY = originY;
                  const move = (moveEvent: PointerEvent) => {
                    const dx = moveEvent.clientX - startX;
                    const dy = moveEvent.clientY - startY;
                    if (Math.abs(dx) + Math.abs(dy) < 4) return;
                    nextX = originX + dx;
                    nextY = originY + dy;
                    if (sticky) {
                      sticky.style.left = `${nextX}px`;
                      sticky.style.top = `${nextY}px`;
                    }
                  };
                  const up = () => {
                    window.removeEventListener("pointermove", move);
                    window.removeEventListener("pointerup", up);
                    if (nextX === originX && nextY === originY) return;
                    onChange(
                      easels.map((easel) =>
                        easel.id === active.id
                          ? {
                              ...easel,
                              cards: easel.cards.map((item) =>
                                item.id === card.id
                                  ? { ...item, x: nextX, y: nextY }
                                  : item,
                              ),
                            }
                          : easel,
                      ),
                    );
                  };
                  window.addEventListener("pointermove", move);
                  window.addEventListener("pointerup", up);
                }}
                placeholder="Sticky"
                className="h-24 w-full resize-none bg-transparent text-sm outline-none"
              />
            </label>
          ))}
        </div>
      ) : (
        <p className="p-6 text-sm text-[var(--muted-ink)]">Create a jam board to sketch and leave stickies.</p>
      )}
    </div>
  );
}

export function BoostsView({
  boosts,
  onChange,
}: {
  boosts: Boost[];
  onChange: (boosts: Boost[]) => void;
}) {
  const [host, setHost] = useState("en.wikipedia.org");
  const [name, setName] = useState("Reader");
  const [css, setCss] = useState("article { max-width: 40rem; }");

  return (
    <div className="paper reading-page h-full overflow-auto">
      <div className="mx-auto w-full max-w-2xl px-5 py-8">
        <h1 className="font-heading text-3xl">Boosts</h1>
        <p className="paper-muted mt-2 text-sm">
          A Boost restyles a site Open Arc can draw itself, such as the Wikipedia
          reader. Sites shown in a frame keep their own look.
        </p>
        <form
          className="mt-6 space-y-3 rounded-2xl bg-white p-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!host.trim() || !css.trim()) return;
            onChange([
              {
                id: uid("boost"),
                host: host.trim().replace(/^www\./, ""),
                name: name.trim() || host.trim(),
                css,
                enabled: true,
              },
              ...boosts,
            ]);
          }}
        >
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" />
          <Input value={host} onChange={(event) => setHost(event.target.value)} placeholder="Host" />
          <Textarea
            value={css}
            onChange={(event) => setCss(event.target.value)}
            className="min-h-28 bg-[var(--surface)] font-mono text-xs"
          />
          <Button type="submit">Save Boost</Button>
        </form>
        <ul className="mt-6 space-y-2">
          {boosts.length === 0 ? (
            <li className="paper-muted text-sm">No Boosts yet.</li>
          ) : (
            boosts.map((boost) => (
              <li key={boost.id} className="rounded-2xl bg-white px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{boost.name}</p>
                    <p className="paper-muted text-xs">{boost.host}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onChange(
                          boosts.map((item) =>
                            item.id === boost.id
                              ? { ...item, enabled: !item.enabled }
                              : item,
                          ),
                        )
                      }
                    >
                      {boost.enabled ? "On" : "Off"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        onChange(boosts.filter((item) => item.id !== boost.id))
                      }
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
