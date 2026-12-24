import type { DetailedHTMLProps, HTMLAttributes } from "react";

type OpenArcDesktop = {
  desktop: true;
  suggest: (query: string) => Promise<string[]>;
  minimize: () => void;
  maximize: () => void;
  close: () => void;
  fullscreen: () => void;
  setTitle: (title: string) => void;
  openExternal: (url: string) => Promise<boolean>;
  findInPage: (
    webContentsId: number,
    text: string,
    forward?: boolean,
    findNext?: boolean,
  ) => Promise<number>;
  stopFind: (webContentsId: number) => Promise<boolean>;
  setZoom: (webContentsId: number, factor: number) => Promise<number>;
  capturePage: (webContentsId: number) => Promise<Uint8Array>;
  captureWindow: () => Promise<Uint8Array>;
  onOpenTab: (callback: (url: string) => void) => () => void;
  onShortcut: (
    callback: (shortcut: {
      key: string;
      control: boolean;
      meta: boolean;
      alt: boolean;
      shift: boolean;
    }) => void,
  ) => () => void;
  onFindResult: (
    callback: (result: {
      webContentsId: number;
      activeMatchOrdinal: number;
      matches: number;
    }) => void,
  ) => () => void;
  onDownload: (callback: (filename: string) => void) => () => void;
};

type WebViewElement = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  src?: string;
  partition?: string;
  allowpopups?: "true" | "false";
};

declare global {
  interface Window {
    openArc?: OpenArcDesktop;
  }

  namespace React {
    namespace JSX {
      interface IntrinsicElements {
        webview: WebViewElement;
      }
    }
  }
}

export {};
