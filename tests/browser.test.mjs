import assert from "node:assert/strict";
import test from "node:test";
import { googleSearchUrl, looksLikeAddress } from "../src/lib/search.ts";
import { suggestionsFromGoogle } from "../src/lib/suggest.ts";
import {
  displayUrl,
  resolveInput,
  samePage,
  titleForUrl,
} from "../src/lib/lumen.ts";

test("plain searches resolve to an internal search request", () => {
  const resolved = resolveInput("weather vancouver");
  assert.ok(resolved);
  assert.equal(resolved.url, "arc:search?q=weather%20vancouver");
  assert.equal(resolved.title, "Search · weather vancouver");
});

test("addresses become https urls and reject credentials", () => {
  assert.equal(resolveInput("example.com")?.url, "https://example.com/");
  assert.equal(resolveInput("https://en.wikipedia.org/wiki/Main_Page")?.url, "https://en.wikipedia.org/wiki/Main_Page");
  assert.equal(resolveInput("javascript:alert(1)"), null);
  assert.equal(resolveInput("https://user:pass@example.com"), null);
});

test("google search urls encode the query", () => {
  assert.equal(
    googleSearchUrl("  open arc browser "),
    "https://www.google.com/search?q=open%20arc%20browser",
  );
});

test("address detection separates urls from searches", () => {
  assert.equal(looksLikeAddress("github.com"), true);
  assert.equal(looksLikeAddress("localhost:3000"), true);
  assert.equal(looksLikeAddress("weather vancouver"), false);
  assert.equal(looksLikeAddress("open arc"), false);
});

test("google suggestion payloads are cleaned and capped", () => {
  const suggestions = suggestionsFromGoogle([
    "wea",
    ["weather", "Weather", "weather vancouver", "", 12, "a", "b", "c", "d", "e", "f", "g", "h"],
  ]);
  assert.deepEqual(suggestions.slice(0, 3), ["weather", "weather vancouver", "a"]);
  assert.equal(suggestions.length, 10);
  assert.deepEqual(suggestionsFromGoogle({}), []);
});

test("empty and oversized suggestion payloads stay empty", () => {
  assert.deepEqual(suggestionsFromGoogle(null), []);
  assert.deepEqual(suggestionsFromGoogle(["q", "nope"]), []);
  assert.equal(googleSearchUrl("   "), "https://www.google.com/search?q=");
  assert.equal(looksLikeAddress("   "), false);
});

test("page titles and display urls stay readable", () => {
  assert.equal(titleForUrl("arc:new"), "New tab");
  assert.equal(displayUrl("https://example.com/"), "https://example.com/");
  assert.equal(samePage("https://www.example.com/a", "https://example.com/a"), true);
  assert.equal(samePage("https://example.com/a", "https://example.com/b"), false);
});

import {
  seedState, createTab, archiveStale, repairSelection, boostForUrl,
  switchProfile, writeBrowserState, getBrowserSnapshot, loadState, saveState,
} from "../src/lib/lumen.ts";
import policy from "../electron/policy.cjs";

test("host ports, loopback and international addresses open directly", () => {
  for (const [raw, url] of [
    ["localhost:3000", "http://localhost:3000/"],
    ["[::1]:9090/hello", "http://[::1]:9090/hello"],
    ["127.0.0.1:8888", "http://127.0.0.1:8888/"],
    ["example.com:443/a", "https://example.com/a"],
    ["bücher.de?q=1", "https://xn--bcher-kva.de/?q=1"],
  ]) assert.equal(resolveInput(raw)?.url, url);
  assert.equal(samePage("http://localhost:3000", "http://localhost:3001"), false);
  assert.equal(samePage("https://site.test/#one", "https://site.test/#two"), false);
});

test("archiving never hides a focused split or active tab", () => {
  const state = seedState();
  const extra = createTab(state.activeSpaceId);
  state.tabs.push(extra);
  state.splitTabIds = [extra.id];
  const later = Date.now() + 86400000;
  const next = archiveStale(state, later);
  assert.equal(next.tabs.find(tab => tab.id === extra.id).kind, "today");
  assert.equal(next.tabs.filter(tab => tab.kind === "archived").length, 2);
  assert.equal(archiveStale({ ...state, archiveAfterHours: 0 }, later).tabs, state.tabs);
});

test("moving or archiving the active tab selects a live peer, never a duplicate split", () => {
  const state = seedState();
  const extra = createTab(state.activeSpaceId);
  state.tabs.push(extra);
  state.splitTabIds = [extra.id, extra.id, state.activeTabId, state.tabs[3].id];
  assert.deepEqual(repairSelection(state).splitTabIds, [extra.id]);
  state.tabs[0].kind = "archived";
  const repaired = repairSelection(state);
  assert.equal(repaired.activeTabId, extra.id);
  assert.equal(repaired.focusedTabId, extra.id);
  assert.deepEqual(repaired.splitTabIds, []);
  state.tabs = [];
  const empty = repairSelection(state);
  assert.equal(empty.tabs[0].id, empty.activeTabId);
});

test("site styles match exact domains and subdomains only", () => {
  const styles = [{ enabled: true, css: "body {color: red}", host: "example.com" }];
  assert.equal(boostForUrl(styles, "https://site.example.com"), styles[0].css);
  assert.equal(boostForUrl(styles, "https://anotherexample.com"), "");
});

test("shell serves only packaged resources and isolates guests", () => {
  const base = policy.APP_URL;
  assert.equal(policy.shellAsset(base), "index.html");
  assert.equal(policy.shellAsset(base + "_next/static/chunks/main.js"), "_next/static/chunks/main.js");
  for (const value of [base + "../package.json", base + "_next/static/%2e%2e/source.js",
    base + "_next/static/%2e%2e%2fsecrets", "http://127.0.0.1:43148/", "file:///tmp"]) {
    assert.equal(policy.shellAsset(value), null);
  }
  const params = { src: "https://example.org", partition: "persist:open-arc-personal" };
  const prefs = { preload: "x", nodeIntegration: true, sandbox: false };
  assert.ok(policy.configureGuest(prefs, params));
  assert.equal(prefs.preload, undefined);
  assert.equal(prefs.sandbox, true);
  assert.equal(prefs.nodeIntegration, false);
  assert.equal(policy.configureGuest({}, { ...params, partition: "" }), false);
  for (const src of ["https://user:p@domain.test", "file:///tmp", "javascript:alert(1)", "data:text/plain,test"]) {
    assert.equal(policy.configureGuest({}, { ...params, src }), false);
  }
  assert.equal(policy.downloadName("..\\folder/../report.pdf"), "report.pdf");
  assert.equal(policy.downloadName("nul.exe"), "download");
});

test("profile switches flush recent edits and invalid primary data falls back to a saved copy", () => {
  const data = new Map();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  } });
  globalThis.window = { clearTimeout, setTimeout, addEventListener() {} };
  globalThis.document = { addEventListener() {} };
  const original = getBrowserSnapshot();
  writeBrowserState(state => ({ ...state, searchEngine: "Bing" }));
  switchProfile("other");
  assert.equal(getBrowserSnapshot().searchEngine, "Google");
  switchProfile("personal");
  assert.equal(getBrowserSnapshot().searchEngine, "Bing");
  saveState(original);
  data.set("open-arc.v1.personal", "{");
  assert.equal(loadState().searchEngine, "Bing");
});
