const path = require("node:path");

// Keep the original storage origin. Only the shell session intercepts HTTP.
// No process listens on this port or supplies the browser UI.
const APP_URL = "http://127.0.0.1:43147/";

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function shellAsset(value) {
  if (!isHttpUrl(value)) return null;
  const url = new URL(value);
  if (url.origin + "/" !== APP_URL) return null;
  if (url.pathname === "/") return "index.html";
  if (/^\/(favicon\.ico|mark\.svg|scenes\/(valley|meadow|coast)\.webp)$/.test(url.pathname)) return url.pathname.slice(1);
  if (!/^\/_next\/static\/[\w.~/@-]+$/.test(url.pathname)) return null;
  return url.pathname.slice(1);
}

function configureGuest(preferences, params) {
  if (!isHttpUrl(params.src) || !/^persist:open-arc-[a-z0-9_-]+$/i.test(params.partition)) return false;
  delete preferences.preload;
  delete preferences.preloadURL;
  Object.assign(preferences, {
    sandbox: true, contextIsolation: true, webSecurity: true, webviewTag: false,
    nodeIntegration: false, nodeIntegrationInSubFrames: false, nodeIntegrationInWorker: false,
    allowRunningInsecureContent: false, experimentalFeatures: false,
  });
  return true;
}

function downloadName(filename) {
  const safe = path.win32.basename(filename).replace(/[<>:"/\\|?*\p{Cc}\p{Cf}]/gu, "_").replace(/[. ]+$/, "");
  return safe && !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(safe) ? safe : "download";
}

module.exports = { APP_URL, isHttpUrl, shellAsset, configureGuest, downloadName };
