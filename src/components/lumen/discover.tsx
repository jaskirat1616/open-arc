"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Boxes, Compass, Images, X } from "lucide-react";
import { getBrowserSnapshot, subscribeBrowser, writeBrowserState } from "@/lib/lumen";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const collections = [
  { scene: "valley", title: "Look up", links: [
    ["Astronomy Picture of the Day", "https://apod.nasa.gov/apod/astropix.html"],
    ["Explore the solar system", "https://science.nasa.gov/solar-system/"],
    ["NASA image library", "https://images.nasa.gov/"],
  ] },
  { scene: "meadow", title: "Get creative", links: [
    ["The Met collection", "https://www.metmuseum.org/art/collection"],
    ["Public Domain Review", "https://publicdomainreview.org/"],
    ["Google Arts & Culture", "https://artsandculture.google.com/"],
  ] },
  { scene: "coast", title: "Explore Earth", links: [
    ["Live wind map", "https://earth.nullschool.net/"],
    ["Wikivoyage", "https://en.wikivoyage.org/"],
    ["Marine life at Ocean Portal", "https://ocean.si.edu/"],
  ] },
];

export function Discover({ onOpen }: { onOpen: (url: string) => void }) {
  const index = useSyncExternalStore(subscribeBrowser, () => getBrowserSnapshot()?.wallpaper ?? 0, () => 0);
  const [open, setOpen] = useState(false);
  const current = collections[index]?.scene ?? "valley";
  function wallpaper(next: number) {
    writeBrowserState(state => ({ ...state, wallpaper: next }));
  }
  return (
    <>
      <div className="scene" style={{ backgroundImage: `url("/scenes/${current}.webp")` }} aria-hidden />
      <footer className="start-footer">
        <button onClick={() => setOpen(true)}><Compass size={17}/> Discover</button>
        <button aria-label="Next wallpaper" title="Next wallpaper" onClick={() => wallpaper((index + 1) % collections.length)}>
          <Images size={17}/>
        </button>
        <button className="start-resources" onClick={() => onOpen("arc:resources")}><Boxes size={16}/> UI resources</button>
        <a href="https://x.com/home" onClick={event => {
          event.preventDefault();
          onOpen("https://x.com/home");
        }}>Made by Jaskirat Singh <ArrowUpRight size={13}/></a>
      </footer>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="discover-panel max-h-[90vh] overflow-auto p-6 sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="text-3xl tracking-tight">Discover</DialogTitle>
            <DialogDescription>Explore a collection or choose a new background.</DialogDescription>
          </DialogHeader>
          <button aria-label="Close Discover" className="absolute top-5 right-5 rounded-full bg-muted p-2" onClick={() => setOpen(false)}><X size={18}/></button>
          <button className="flex items-center gap-2 rounded-xl bg-muted p-3 text-sm font-medium" onClick={() => onOpen("arc:resources")}><Boxes size={16}/> UI resources for designers and AI agents <ArrowUpRight className="ml-auto" size={16}/></button>
          <div className="grid gap-5 sm:grid-cols-3">
            {collections.map(({ scene, title, links }, i) => (
              <section key={scene} className="min-w-0">
                <button className="scene-picker" style={{ backgroundImage: `url("/scenes/${scene}.webp")` }}
                  aria-label={`Use ${scene} wallpaper`} aria-pressed={current === scene}
                  onClick={() => wallpaper(i)}>
                  <span>{current === scene ? "Current wallpaper" : "Set wallpaper"}</span>
                </button>
                <h3 className="my-3 text-lg font-semibold tracking-tight">{title}</h3>
                {links.map(([label, url]) => (
                  <button key={url} title={url} className="discover-link" onClick={() => { setOpen(false); onOpen(url); }}>
                    {label}<ArrowUpRight className="shrink-0 opacity-60" size={15}/>
                  </button>
                ))}
              </section>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
