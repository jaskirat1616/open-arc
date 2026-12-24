const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { shellAsset } = require("./policy.cjs");

const root = path.join(__dirname, "..", "out");
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript",
  ".css": "text/css", ".woff2": "font/woff2", ".ico": "image/x-icon",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp",
};

function registerShell(ses) {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const hashes = Array.from(html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g),
    ([, code]) => "'sha256-" + createHash("sha256").update(code).digest("base64") + "'");
  const policy = [
    "default-src 'none'", "script-src 'self' " + hashes.join(" "),
    "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
    "font-src 'self' data:", "connect-src 'self' data: blob:",
    "frame-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
  ].join("; ");
  ses.protocol.handle("http", async request => {
    const file = shellAsset(request.url);
    const type = file && types[path.extname(file)];
    if (!type || request.method !== "GET") return new Response(null, { status: 403 });
    try {
      const body = file === "index.html" ? html : await fs.promises.readFile(path.join(root, file));
      return new Response(body, { headers: {
        "Content-Type": type, "Content-Security-Policy": policy,
        "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store",
      } });
    } catch {
      return new Response(null, { status: 404 });
    }
  });
}

module.exports = { registerShell };
