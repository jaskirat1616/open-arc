"use client";

import { useEffect, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  captureNode,
  captureSharedScreen,
  copyBlob,
  downloadBlob,
  screenshotFilename,
} from "@/lib/capture";
import { pngBlob } from "@/lib/desktop";

type Scope = "page" | "window" | "screen";

export function CaptureDialog({
  open,
  title,
  embedded,
  pageContentsId,
  pageRef,
  windowRef,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  embedded: boolean;
  pageContentsId: number | null;
  pageRef: RefObject<HTMLElement | null>;
  windowRef: RefObject<HTMLElement | null>;
  onOpenChange: (open: boolean) => void;
}) {
  const [scope, setScope] = useState<Scope>(embedded ? "screen" : "page");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const runCapture = async () => {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      let next: Blob;
      if (window.openArc && scope === "page" && pageContentsId != null) {
        next = pngBlob(await window.openArc.capturePage(pageContentsId));
      } else if (window.openArc && scope === "window") {
        next = pngBlob(await window.openArc.captureWindow());
      } else if (scope === "screen") {
        next = await captureSharedScreen();
      } else {
        const node = scope === "window" ? windowRef.current : pageRef.current;
        if (!node) throw new Error("There is no page ready to capture.");
        next = await captureNode(node);
      }
      setBlob(next);
      setPreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(next);
      });
    } catch (reason) {
      setBlob(null);
      setError(reason instanceof Error ? reason.message : "The capture failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[min(88dvh,720px)] overflow-y-auto sm:max-w-lg" data-capture-ignore="true">
        <DialogHeader>
          <DialogTitle>Screenshot</DialogTitle>
          <DialogDescription>
            Capture this page, the whole window, or the screen.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["page", "This page"],
              ["window", "Whole window"],
              ["screen", "Screen"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={scope === value ? "default" : "outline"}
              onClick={() => setScope(value)}
            >
              {label}
            </Button>
          ))}
        </div>

        {embedded && scope !== "screen" ? (
          <p className="text-xs text-muted-foreground">
            This tab is showing a site inside the page. A page or window capture can leave that site blank. Use Screen, then choose this browser tab, to save what you actually see.
          </p>
        ) : null}

        {error ? <p className="text-sm text-[var(--destructive)]">{error}</p> : null}

        {preview ? (
          // Blob previews are local object URLs, so next/image is the wrong loader.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={preview}
            alt={`Screenshot of ${title}`}
            className="max-h-72 w-full rounded-xl border border-black/8 bg-black/4 object-contain"
          />
        ) : (
          <div className="grid h-36 place-items-center rounded-xl border border-dashed border-black/10 text-sm text-muted-foreground">
            {busy ? "Capturing…" : "No screenshot yet."}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => void runCapture()} disabled={busy}>
            {preview ? "Capture again" : "Capture"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!blob}
            onClick={() => {
              if (!blob) return;
              void copyBlob(blob)
                .then(() => setCopied(true))
                .catch((reason: unknown) => {
                  setError(reason instanceof Error ? reason.message : "The image could not be copied.");
                });
            }}
          >
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button
            type="button"
            disabled={!blob}
            onClick={() => {
              if (!blob) return;
              downloadBlob(blob, screenshotFilename(title));
            }}
          >
            Download PNG
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
