const { app, BrowserWindow, Menu, dialog, desktopCapturer, ipcMain, session, shell, webContents } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

const { APP_URL, isHttpUrl, configureGuest, downloadName } = require("./policy.cjs");
const { registerShell } = require("./shell.cjs");

const customData = app.commandLine.getSwitchValue("user-data-dir");
const dataPath = customData || path.join(app.getPath("appData"), "open-arc");
const hasLegacyData = fs.existsSync(path.join(dataPath, "Local Storage", "leveldb"));
fs.mkdirSync(dataPath, { recursive: true });
app.setPath("userData", dataPath);
const { migrateStorage } = require("./migrate.cjs");
let starting = true;

function trustedWindow(event) {
  const win = BrowserWindow.fromWebContents(event.sender);
  return win && win.webContents === event.sender && event.senderFrame === event.sender.mainFrame &&
    event.senderFrame.url === APP_URL ? win : null;
}

function guest(event, id) {
  if (!trustedWindow(event) || !Number.isSafeInteger(id)) return null;
  const page = webContents.fromId(id);
  return page?.getType() === "webview" && page.hostWebContents === event.sender ? page : null;
}

function chromeUserAgent() {
  return app.userAgentFallback
    .replace(/ Electron\/[\d.]+/g, "")
    .replace(/ open-arc\/[\d.]+/gi, "");
}

function boundsPath() {
  return path.join(app.getPath("userData"), "window-bounds.json");
}

function readBounds() {
  try {
    const parsed = JSON.parse(fs.readFileSync(boundsPath(), "utf8"));
    if (
      typeof parsed.width === "number" &&
      typeof parsed.height === "number" &&
      parsed.width >= 720 &&
      parsed.height >= 520
    ) {
      return parsed;
    }
  } catch {
    // First launch uses the default size.
  }
  return { width: 1440, height: 920 };
}

function saveBounds(win) {
  if (!win || win.isDestroyed() || win.isMinimized()) return;
  const bounds = win.isMaximized() ? win.getNormalBounds() : win.getBounds();
  try {
    fs.writeFileSync(boundsPath(), JSON.stringify({ ...bounds, maximized: win.isMaximized() }));
  } catch (error) {
    console.warn("Window size could not be saved", error.message);
  }
}

function attachSession(ses) {
  ses.setUserAgent(chromeUserAgent());
  const automatic = new Set(["clipboard-sanitized-write"]);
  const pending = new Set();
  ses.setPermissionCheckHandler((_page, permission) => automatic.has(permission));
  ses.setPermissionRequestHandler((page, permission, callback, details) => {
    if (automatic.has(permission)) return callback(true);
    const host = page?.hostWebContents;
    const win = host && BrowserWindow.fromWebContents(host);
    const requestUrl = details.requestingUrl;
    const labels = {
      media: (details.mediaTypes ?? []).map(t => t === "video" ? "camera" : "microphone").join(" and "),
      notifications: "notifications",
      fullscreen: "full screen",
    };
    if (!win?.isFocused() || !details.isMainFrame || !labels[permission] ||
        !isHttpUrl(requestUrl) || !requestUrl.startsWith("https:") ||
        new URL(requestUrl).origin !== new URL(page.getURL()).origin || pending.has(page)) {
      return callback(false);
    }
    const url = page.getURL();
    pending.add(page);
    dialog.showMessageBox(win, {
      type: "question", buttons: ["Deny", "Allow once"], defaultId: 0, cancelId: 0,
      message: "Allow " + labels[permission] + "?",
      detail: new URL(requestUrl).origin,
    }).then(({ response }) => response === 1 && !page.isDestroyed() && page.getURL() === url,
      () => false).then(allowed => { pending.delete(page); callback(allowed); });
  });
  ses.on("will-download", (_event, item, page) => {
    // Let Chromium display the native Save As dialog and handle existing files.
    const filename = downloadName(item.getFilename());
    const host = page?.hostWebContents || page;
    item.setSaveDialogOptions({ defaultPath: path.join(app.getPath("downloads"), filename) });
    item.once("done", (_doneEvent, state) => {
      if (!host || host.isDestroyed() || state === "cancelled") return;
      host.send("download-done", state === "completed" ? path.basename(item.getSavePath()) : "");
    });
  });
}

function sendToFocused(channel, payload) {
  const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
  win?.webContents.send(channel, payload);
}

function installMenu() {
  const isMac = process.platform === "darwin";
  const template = [
    ...(isMac
      ? [{
          label: "Open Arc",
          submenu: [
            { role: "about" },
            { type: "separator" },
            { role: "hide" },
            { role: "hideOthers" },
            { role: "unhide" },
            { type: "separator" },
            { role: "quit" },
          ],
        }]
      : []),
    {
      label: "File",
      submenu: [
        { label: "New Tab", accelerator: "CmdOrCtrl+T", click: () => sendToFocused("browser-shortcut", { key: "t", control: !isMac, meta: isMac, alt: false, shift: false }) },
        { label: "Close Tab", accelerator: "CmdOrCtrl+W", click: () => sendToFocused("browser-shortcut", { key: "w", control: !isMac, meta: isMac, alt: false, shift: false }) },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" },
      ],
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
        { type: "separator" },
        { label: "Find", accelerator: "CmdOrCtrl+F", click: () => sendToFocused("browser-shortcut", { key: "f", control: !isMac, meta: isMac, alt: false, shift: false }) },
      ],
    },
    {
      label: "View",
      submenu: [
        { label: "Reload", accelerator: "CmdOrCtrl+R", click: () => sendToFocused("browser-shortcut", { key: "r", control: !isMac, meta: isMac, alt: false, shift: false }) },
        { label: "Toggle Chrome", accelerator: "CmdOrCtrl+Shift+F", click: () => sendToFocused("browser-shortcut", { key: "f", control: !isMac, meta: isMac, alt: false, shift: true }) },
        { role: "togglefullscreen" },
      ],
    },
    {
      label: "Window",
      submenu: [{ role: "minimize" }, { role: "zoom" }, ...(isMac ? [{ type: "separator" }, { role: "front" }] : [{ role: "close" }])],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const saved = readBounds();
  const win = new BrowserWindow({
    width: saved.width,
    height: saved.height,
    x: saved.x,
    y: saved.y,
    minWidth: 720,
    minHeight: 520,
    title: "Open Arc",
    ...(process.platform === "darwin" ? {
      titleBarStyle: "hiddenInset", trafficLightPosition: { x: 16, y: 14 },
    } : {}),
    backgroundColor: "#14121c",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true,
    },
  });

  win.once("ready-to-show", () => {
    if (saved.maximized !== false) win.maximize();
    win.show();
  });

  win.on("close", () => saveBounds(win));
  win.webContents.on("will-attach-webview", (event, prefs, params) => {
    if (!configureGuest(prefs, params)) event.preventDefault();
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isHttpUrl(url)) win.webContents.send("open-tab", url);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", event => event.preventDefault());
  win.webContents.on("will-redirect", event => event.preventDefault());

  win.loadURL(APP_URL).catch(error => {
    dialog.showErrorBox("Open Arc could not start", error.message);
    app.quit();
  });
  return win;
}

const locked = app.requestSingleInstanceLock();
if (!locked) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  });
}

app.whenReady().then(async () => {
  if (!locked) return;
  app.setName("Open Arc");
  app.setAboutPanelOptions({ applicationName: "Open Arc", applicationVersion: app.getVersion() });
  installMenu();
  app.userAgentFallback = chromeUserAgent();
  attachSession(session.defaultSession);
  app.on("session-created", attachSession);
  await migrateStorage(session.defaultSession, dataPath, hasLegacyData);
  registerShell(session.defaultSession);
  session.defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
    if (request.frame?.url !== APP_URL || !request.userGesture) return callback({});
    try {
      const sources = await desktopCapturer.getSources({ types: ["screen"] });
      if (!sources.length) return callback({});
      const { response } = await dialog.showMessageBox({
        message: "Choose a screen to capture", buttons: ["Cancel", ...sources.map(s => s.name)],
        defaultId: 0, cancelId: 0,
      });
      callback(response ? { video: sources[response - 1] } : {});
    } catch { callback({}); }
  }, { useSystemPicker: true });

  app.on("web-contents-created", (_event, contents) => {
    if (contents.getType() !== "webview") return;
    contents.setWindowOpenHandler(({ url }) => {
      if (isHttpUrl(url)) {
        const host = contents.hostWebContents;
        host?.send("open-tab", url);
      }
      return { action: "deny" };
    });
    contents.on("will-navigate", (event, url) => {
      if (!isHttpUrl(url)) event.preventDefault();
    });
    contents.on("will-redirect", (event, url, _inPlace, mainFrame) => {
      if (mainFrame && !isHttpUrl(url)) event.preventDefault();
    });
    contents.on("found-in-page", (_event, result) => {
      contents.hostWebContents?.send("found-in-page", {
        webContentsId: contents.id,
        activeMatchOrdinal: result.activeMatchOrdinal,
        matches: result.matches,
      });
    });
    contents.on("before-input-event", (event, input) => {
      if (input.type !== "keyDown") return;
      const key = input.key.length === 1 ? input.key.toLowerCase() : input.key;
      const mod = process.platform === "darwin" ? input.meta : input.control;
      const browserKey =
        (input.control && input.key === "Tab") ||
        input.key === "F5" ||
        input.key === "F11" ||
        (input.alt && (input.key === "ArrowLeft" || input.key === "ArrowRight")) ||
        (mod && ["l", "k", "t", "w", "r", "d", "s", "f", "\\", "=", "+", "-", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].includes(key)) ||
        (mod && input.shift && ["s", "c", "n", "t", "f"].includes(key));
      if (!browserKey) return;
      event.preventDefault();
      contents.hostWebContents?.send("browser-shortcut", {
        key: input.key,
        control: input.control,
        meta: input.meta,
        alt: input.alt,
        shift: input.shift,
      });
    });
  });

  ipcMain.handle("suggest", async (event, query) => {
    if (!trustedWindow(event) || typeof query !== "string" || !query || query.length > 200) return [];
    try {
      const url = new URL("https://suggestqueries.google.com/complete/search?client=firefox&hl=en");
      url.searchParams.set("q", query);
      const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(3500) });
      return response.ok ? (await response.json())[1] : [];
    } catch { return []; }
  });
  ipcMain.on("window-minimize", (event) => {
    trustedWindow(event)?.minimize();
  });
  ipcMain.on("window-maximize", (event) => {
    const win = trustedWindow(event);
    if (!win) return;
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
  });
  ipcMain.on("window-close", (event) => {
    trustedWindow(event)?.close();
  });
  ipcMain.on("window-fullscreen", (event) => {
    const win = trustedWindow(event);
    if (!win) return;
    win.setFullScreen(!win.isFullScreen());
  });
  ipcMain.on("window-title", (event, title) => {
    const win = trustedWindow(event);
    if (!win || typeof title !== "string") return;
    win.setTitle(title.trim() ? `${title.trim()} — Open Arc` : "Open Arc");
  });
  ipcMain.handle("open-external", async (event, url) => {
    if (!trustedWindow(event) || !isHttpUrl(url)) return false;
    return shell.openExternal(url).then(() => true, () => false);
  });
  ipcMain.handle("capture-page", async (event, id) => {
    const contents = guest(event, id);
    if (!contents) throw new Error("That page is not ready to capture.");
    const image = await contents.capturePage();
    return image.toPNG();
  });
  ipcMain.handle("capture-window", async (event) => {
    const win = trustedWindow(event);
    if (!win) throw new Error("The window is not ready to capture.");
    const image = await win.capturePage();
    return image.toPNG();
  });
  ipcMain.handle("find-in-page", async (event, id, text, forward = true, findNext = false) => {
    const contents = guest(event, id);
    if (!contents || typeof text !== "string" || !text) return 0;
    return contents.findInPage(text, { forward, findNext: !findNext, matchCase: false });
  });
  ipcMain.handle("stop-find", async (event, id) => {
    const contents = guest(event, id);
    contents?.stopFindInPage("clearSelection");
    return true;
  });
  ipcMain.handle("set-zoom", async (event, id, factor) => {
    const contents = guest(event, id);
    if (!contents || !Number.isFinite(factor)) return 1;
    const next = factor === 0 ? 1 : Math.min(3, Math.max(0.5, contents.getZoomFactor() + factor));
    contents.setZoomFactor(next);
    return next;
  });

  starting = false;
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch(error => {
  dialog.showErrorBox("Open Arc could not start", error.message);
  app.quit();
});

app.on("window-all-closed", () => {
  if (!starting && process.platform !== "darwin") app.quit();
});
