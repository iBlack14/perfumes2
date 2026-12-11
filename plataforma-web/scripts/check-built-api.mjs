import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const port = 4107;
const tempRoot = process.env.LOCALAPPDATA
  ? path.join(process.env.LOCALAPPDATA, "Temp", "opencode")
  : os.tmpdir();
const dataDir = await mkdtemp(path.join(tempRoot, "api-build-"));
const child = spawn(process.execPath, ["apps/api/dist/index.js"], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    API_HOST: "127.0.0.1",
    API_PORT: String(port),
    DATABASE_URL: "",
    PGLITE_DATA_DIR: dataDir,
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
child.stdout.on("data", (chunk) => { output += chunk; });
child.stderr.on("data", (chunk) => { output += chunk; });

try {
  let healthy = false;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`La API terminó antes del healthcheck:\n${output}`);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/health`);
      const body = await response.json();
      if (response.ok && body.ok === true && body.mode === "pglite") {
        healthy = true;
        break;
      }
    } catch {
      // La primera migración puede tardar unos segundos.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!healthy) throw new Error(`La API compilada no respondió:\n${output}`);
  console.log("API compilada: migración y healthcheck correctos en una base temporal.");
} finally {
  if (child.exitCode === null) {
    const stopped = new Promise((resolve) => child.once("exit", resolve));
    child.kill();
    await stopped;
  }
  await rm(dataDir, { recursive: true, force: true });
}
