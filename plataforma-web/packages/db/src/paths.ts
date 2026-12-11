import { existsSync } from "node:fs";
import path from "node:path";

export function findProjectRoot(start = process.cwd()): string {
  let current = path.resolve(start);
  for (let i = 0; i < 8; i += 1) {
    if (existsSync(path.join(current, "pnpm-workspace.yaml"))) return current;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return process.cwd();
}

export const projectRoot = findProjectRoot();
export const pgliteDataDir = path.resolve(
  projectRoot,
  process.env.PGLITE_DATA_DIR?.trim() || "data/pglite",
);
export const migrationsDir = path.resolve(projectRoot, "packages/db/drizzle");
export const uploadsDir = path.resolve(projectRoot, "apps/api/uploads");
