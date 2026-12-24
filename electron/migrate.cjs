const { BrowserWindow } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { APP_URL } = require("./policy.cjs");

// Old launchers used the first free port from 43147 through 43166. Look for
// existing data only before the first bundled launch, in an isolated, blank
// renderer without a preload. Never contact a local server or replace a profile.
async function migrateStorage(session, userData, hasLegacyData) {
  const marker = path.join(userData, ".bundled-ui");
  if (fs.existsSync(marker)) return;
  if (hasLegacyData) {
    const probe = new BrowserWindow({ show: false, webPreferences: {
      sandbox: true, contextIsolation: true, nodeIntegration: false,
    } });
    session.protocol.handle("http", () => new Response("<!doctype html>", {
      headers: { "Content-Type": "text/html", "Content-Security-Policy": "default-src 'none'" },
    }));
    try {
      const page = probe.webContents;
      for (let port = 43147; port <= 43166; port++) {
        await probe.loadURL("http://127.0.0.1:" + port + "/");
        const saved = await page.executeJavaScript(`Object.entries(localStorage).filter(([key]) =>
          /^(open-arc[.](profiles|activeProfile|v1[.][a-z0-9_-]+([.]bak)?)|lumen[.]browser[.]v1)$/i.test(key))`);
        if (!saved.length) continue;
        if (port !== 43147) {
          await probe.loadURL(APP_URL);
          await page.executeJavaScript(`for (const [key, value] of ${JSON.stringify(saved)}) {
            if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
          }`);
        }
        break;
      }
    } finally {
      session.protocol.unhandle("http");
      probe.destroy();
    }
  }
  fs.writeFileSync(marker, "1");
}

module.exports = { migrateStorage };
