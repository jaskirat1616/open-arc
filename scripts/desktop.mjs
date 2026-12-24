import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);

function newest(target) {
  const stat = fs.statSync(target);
  if (!stat.isDirectory()) return stat.mtimeMs;
  return Math.max(stat.mtimeMs, ...fs.readdirSync(target).map(entry => newest(path.join(target, entry))));
}

const index = "out/index.html";
if (!fs.existsSync(index) || ["src", "public", "package-lock.json", "next.config.ts", "tsconfig.json"]
  .some(file => newest(file) > newest(index))) {
  const result = spawnSync(process.execPath, [require.resolve("next/dist/bin/next"), "build"], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const desktop = spawn(require("electron"), [root], { stdio: "inherit" });
desktop.on("error", error => { console.error(error); process.exitCode = 1; });
desktop.on("exit", code => { process.exitCode = code ?? 1; });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => desktop.kill());
