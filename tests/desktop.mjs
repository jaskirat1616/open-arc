import { _electron as electron } from "playwright-core";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";

const profile = await fs.mkdtemp(path.join(os.tmpdir(), "open-arc-smoke-"));
const server = http.createServer((request, response) => {
  response.setHeader("Content-Type", "text/html");
  response.end(`<title>Fixture ${request.url}</title><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32'%3E%3Ccircle cx='16' cy='16' r='14' fill='red'/%3E%3C/svg%3E"><input id="draft"><a href="/second">Second</a> hello hello`);
}).listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
let app;
try {
  app = await electron.launch({
    executablePath: process.env.OPEN_ARC_APP,
    args: [...(process.env.OPEN_ARC_APP ? [] : ["."]), "--user-data-dir=" + profile],
    timeout: 20000,
  });
  app.process().stderr.on("data", data => console.log(String(data).trim().slice(0, 500)));
  const page = await app.firstWindow({ timeout: 10000 });
  page.setDefaultTimeout(12000);
  assert.equal(await app.evaluate(({ app }) => app.getPath("userData")), profile);
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  page.on("console", msg => { if (msg.type() === "error") console.error(msg.text().slice(0,300)); });
  await page.locator("#lumen-search").first().waitFor();
  if (process.env.OPEN_ARC_SCREENSHOT) await page.screenshot({ path: process.env.OPEN_ARC_SCREENSHOT });
  const byName = name => page.getByRole("button", { name, exact: true });
  await byName("Discover").click();
  await byName("Use meadow wallpaper").click();
  await byName("Close Discover").click();
  await page.waitForFunction(() => document.querySelector(".scene").style.backgroundImage.includes("meadow"));
  await byName("Hide tabs and toolbar").click();
  await page.waitForFunction(() => document.querySelector(".chrome-stack").offsetHeight === 0);
  await page.keyboard.press((process.platform === "darwin" ? "Meta" : "Control") + "+Shift+f");
  await byName("Hide tabs and toolbar").waitFor();
  await byName("UI resources").click();
  await byName("Select Lucide").click();
  await byName("Select Motion").click();
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: async text => { document.body.dataset.copied = text; },
    } });
  });
  await page.locator(".copy-resources").click();
  const text = await page.locator("body").getAttribute("data-copied");
  assert.match(text, /lucide.dev/);
  assert.match(text, /motion.dev/);
  assert.doesNotMatch(text, /radix-ui/);
  await page.getByText("Copied 2 links").waitFor();
  await byName("Back").click();
  await page.locator("#lumen-search").first().fill(origin);
  await page.locator("#lumen-search").first().press("Enter");
  await page.waitForFunction(() => document.querySelector("webview")?.getTitle()?.startsWith("Fixture"));
  await page.locator(".site-favicon").first().waitFor();
  const mod = process.platform === "darwin" ? "Meta" : "Control";
  const guest = code => page.evaluate(code => document.querySelector("section:not([hidden]) webview").executeJavaScript(code), code);
  const button = name => page.getByRole("button", { name, exact: true });
  assert.equal(await guest("typeof window.openArc + ':' + typeof window.require"), "undefined:undefined");
  await guest('document.querySelector("a").click()');
  await page.waitForFunction(() => document.querySelector("webview").getURL().endsWith("/second"));
  await button("Back").click();
  await page.waitForFunction(url => document.querySelector("webview").getURL() === url, origin + "/");
  await button("Forward").click();
  await page.waitForFunction(() => document.querySelector("webview").getTitle() === "Fixture /second");
  await guest('document.querySelector("input").value = "still here"');
  await page.keyboard.press(mod + "+t");
  await button("Close Command Bar").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("#lumen-search").waitFor();
  await page.keyboard.press("Control+Tab");
  await page.locator("webview:visible").waitFor();
  assert.equal(await guest('document.querySelector("input").value'), "still here");
  await page.keyboard.press(mod + "+f");
  await page.getByLabel("Find in page", { exact: true }).fill("hello");
  await page.waitForFunction(() => document.querySelector(".find-count")?.textContent?.endsWith("/2"));
  await button("Close find").click();
  await button("Split view").click();
  await page.locator("#lumen-search").waitFor();
  assert.equal(await page.locator("section.page-surface:visible").count(), 2);
  await button("Exit split view").click();
  assert.equal(await guest('document.querySelector("input").value'), "still here");
  await page.keyboard.press(mod + "+w");
  await page.locator("#lumen-search").first().waitFor();
  await page.keyboard.press(mod + "+Shift+t");
  await page.locator("webview:visible").waitFor();
  await page.waitForFunction(() => document.querySelector("webview").getTitle() === "Fixture /second");
  await page.keyboard.press(mod + "+Shift+s");
  await page.getByRole("heading", { name: "Screenshot" }).waitFor();
  await page.keyboard.press("Escape");
  await button("Search settings").click();
  await page.locator("select").selectOption("Bing");
  await button("Done").click();
  await page.reload();
  await page.locator("webview:visible").waitFor();
  await button("Search settings").click();
  assert.equal(await page.locator("select").inputValue(), "Bing");
  await button("Done").click();
  await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0];
    win.unmaximize();
    win.setSize(760, 540);
  });
  await button("Open Spaces and tabs").waitFor();
  await button("Open Spaces and tabs").click();
  await button("Close sidebar").click();
  assert.deepEqual(errors, []);
  console.log("Desktop smoke passed");
} catch (error) {
  console.error(await app?.windows()[0]?.locator("body").innerText({ timeout: 2000 }).catch(() => ""));
  throw error;
} finally {
  await app?.close();
  server.close();
  await fs.rm(profile, { force: true, recursive: true, maxRetries: 4 });
}
