import { config } from "dotenv";
import path from "node:path";
import { findProjectRoot } from "./paths";

let loaded = false;

/** Carga el .env de la raiz del monorepo, sin importar desde que app se ejecute. */
export function loadEnv(): void {
  if (loaded) return;
  const root = findProjectRoot();
  config({ path: path.join(root, ".env"), quiet: true });
  loaded = true;
}
