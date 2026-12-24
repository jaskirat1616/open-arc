const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("openArc", {
  desktop: true,
  suggest: (query) => ipcRenderer.invoke("suggest", query),
  minimize: () => ipcRenderer.send("window-minimize"),
  maximize: () => ipcRenderer.send("window-maximize"),
  close: () => ipcRenderer.send("window-close"),
  fullscreen: () => ipcRenderer.send("window-fullscreen"),
  setTitle: (title) => ipcRenderer.send("window-title", title),
  openExternal: (url) => ipcRenderer.invoke("open-external", url),
  capturePage: (webContentsId) => ipcRenderer.invoke("capture-page", webContentsId),
  captureWindow: () => ipcRenderer.invoke("capture-window"),
  findInPage: (webContentsId, text, forward, findNext) =>
    ipcRenderer.invoke("find-in-page", webContentsId, text, forward, findNext),
  stopFind: (webContentsId) => ipcRenderer.invoke("stop-find", webContentsId),
  setZoom: (webContentsId, factor) => ipcRenderer.invoke("set-zoom", webContentsId, factor),
  onOpenTab: (callback) => {
    const listener = (_event, url) => callback(url);
    ipcRenderer.on("open-tab", listener);
    return () => ipcRenderer.removeListener("open-tab", listener);
  },
  onShortcut: (callback) => {
    const listener = (_event, shortcut) => callback(shortcut);
    ipcRenderer.on("browser-shortcut", listener);
    return () => ipcRenderer.removeListener("browser-shortcut", listener);
  },
  onFindResult: (callback) => {
    const listener = (_event, result) => callback(result);
    ipcRenderer.on("found-in-page", listener);
    return () => ipcRenderer.removeListener("found-in-page", listener);
  },
  onDownload: (callback) => {
    const listener = (_event, filename) => callback(filename);
    ipcRenderer.on("download-done", listener);
    return () => ipcRenderer.removeListener("download-done", listener);
  },
});
