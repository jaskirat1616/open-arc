"use client";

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
  PAGE_SIZES,
  THEME_PRESETS,
  UI_FONTS,
  type Appearance,
  type PageFont,
  type Space,
  type UiFont,
} from "@/lib/lumen";

export function ThemeDialog({
  open,
  space,
  appearance,
  uiFont,
  pageFont,
  pageFontSize,
  onOpenChange,
  onSpace,
  onAppearance,
  onFonts,
  onReset,
}: {
  open: boolean;
  space: Space;
  appearance: Appearance;
  uiFont: UiFont;
  pageFont: PageFont;
  pageFontSize: number;
  onOpenChange: (open: boolean) => void;
  onSpace: (patch: Partial<Pick<Space, "colors" | "intensity" | "grain">>) => void;
  onAppearance: (appearance: Appearance) => void;
  onFonts: (patch: { uiFont?: UiFont; pageFont?: PageFont; pageFontSize?: number }) => void;
  onReset: () => void;
}) {
  const setColor = (index: number, color: string) => {
    const colors = [...space.colors];
    colors[index] = color;
    onSpace({ colors });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(88dvh,680px)] flex-col overflow-hidden sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Theme for {space.name}</DialogTitle>
          <DialogDescription>
            Each Space keeps its own colors. Appearance and fonts apply to every Space.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        <div className="flex gap-2">
          {(
            [
              ["auto", "Auto"],
              ["light", "Light"],
              ["dark", "Dark"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={appearance === value ? "default" : "outline"}
              onClick={() => onAppearance(value)}
            >
              {label}
            </Button>
          ))}
        </div>

        <div>
          <p className="mb-2 text-xs text-muted-foreground">Presets</p>
          <div className="grid grid-cols-4 gap-2">
            {THEME_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => onSpace({ colors: preset.colors })}
                className="rounded-xl border border-black/8 p-1.5 text-left"
              >
                <span
                  className="mb-1 block h-8 rounded-lg"
                  style={{
                    background: `linear-gradient(118deg, ${preset.colors.join(", ")})`,
                  }}
                />
                <span className="block truncate text-[11px]">{preset.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Colors</p>
            <div className="flex gap-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={space.colors.length <= 1}
                onClick={() => onSpace({ colors: space.colors.slice(0, -1) })}
              >
                Remove
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={space.colors.length >= 3}
                onClick={() => onSpace({ colors: [...space.colors, space.colors[space.colors.length - 1]] })}
              >
                Add color
              </Button>
            </div>
          </div>
          <div className="flex gap-2">
            {space.colors.map((color, index) => (
              <label key={`${color}-${index}`} className="flex flex-1 flex-col gap-1 text-[11px]">
                Color {index + 1}
                <input
                  type="color"
                  value={color}
                  aria-label={`Space color ${index + 1}`}
                  onChange={(event) => setColor(index, event.target.value)}
                  className="h-9 w-full cursor-pointer rounded-md border border-black/10 bg-transparent"
                />
              </label>
            ))}
          </div>
        </div>

        <label className="block text-xs">
          Intensity
          <input
            type="range"
            min={35}
            max={100}
            value={Math.round(space.intensity * 100)}
            onChange={(event) => onSpace({ intensity: Number(event.target.value) / 100 })}
            className="mt-1 w-full"
          />
        </label>
        <label className="block text-xs">
          Grain
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(space.grain * 100)}
            onChange={(event) => onSpace({ grain: Number(event.target.value) / 100 })}
            className="mt-1 w-full"
          />
        </label>

        <label className="block text-xs">
          Browser font
          <select
            className="mt-1 h-9 w-full rounded-lg border border-black/10 bg-transparent px-2"
            value={uiFont}
            onChange={(event) => onFonts({ uiFont: event.target.value as UiFont })}
          >
            {UI_FONTS.map((font) => (
              <option key={font.id} value={font.id}>
                {font.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs">
          Reading font
          <select
            className="mt-1 h-9 w-full rounded-lg border border-black/10 bg-transparent px-2"
            value={pageFont}
            onChange={(event) => onFonts({ pageFont: event.target.value as PageFont })}
          >
            <option value="match">Match the browser</option>
            {UI_FONTS.map((font) => (
              <option key={font.id} value={font.id}>
                {font.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs">
          Reading size
          <select
            className="mt-1 h-9 w-full rounded-lg border border-black/10 bg-transparent px-2"
            value={pageFontSize}
            onChange={(event) => onFonts({ pageFontSize: Number(event.target.value) })}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}%
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-muted-foreground">
          Reading font and size apply to pages Open Arc draws, including the Wikipedia reader, Library, Notes, and Search. A site inside the page keeps its own type.
        </p>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onReset}>
            Reset this Space
          </Button>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
