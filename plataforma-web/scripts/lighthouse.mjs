import { spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const url = process.argv[2] || "http://127.0.0.1:3000";
const directory = path.resolve("reports", "lighthouse");
await mkdir(directory, { recursive: true });

const chromePath = process.env.CHROME_PATH || chromium.executablePath();
const cli = path.resolve("node_modules", "lighthouse", "cli", "index.js");
const target = path.join(directory, "site");
const args = [
  cli,
  url,
  "--output=html",
  "--output=json",
  `--output-path=${target}`,
  "--chrome-flags=--headless --no-sandbox",
  "--quiet",
];

console.log(`Auditando ${url} con ${chromePath}`);
const child = spawn(process.execPath, args, {
  stdio: "inherit",
  env: { ...process.env, CHROME_PATH: chromePath },
});
const code = await new Promise((resolve) => child.on("exit", resolve));
if (code !== 0) process.exit(code || 1);

const report = JSON.parse(await readFile(`${target}.report.json`, "utf8"));
for (const [key, category] of Object.entries(report.categories ?? {})) {
  console.log(`${key}: ${Math.round((category.score ?? 0) * 100)}`);
}
console.log(`Informe: ${target}.report.html`);
