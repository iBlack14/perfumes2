import { mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import type { PgDatabase } from "drizzle-orm/pg-core";
import postgres from "postgres";
import { loadEnv } from "./env";
import { migrationsDir, pgliteDataDir } from "./paths";
import * as schema from "./schema";

loadEnv();

export type DatabaseMode = "pglite" | "postgres";
export type Database = PgDatabase<any, typeof schema>;

type DbState = {
  db: Database;
  mode: DatabaseMode;
  close: () => Promise<void>;
};

let state: DbState | null = null;

/**
 * PostgreSQL real en produccion (DATABASE_URL) o PostgreSQL embebido (PGlite)
 * en desarrollo/local. El esquema y las consultas son identicos.
 */
export async function connectDb(): Promise<DbState> {
  if (state) return state;

  const url = process.env.DATABASE_URL?.trim();

  if (url) {
    const client = postgres(url, { max: 10, onnotice: () => {} });
    const db = drizzlePostgres(client, { schema });
    state = {
      db: db as unknown as Database,
      mode: "postgres",
      close: async () => {
        await client.end({ timeout: 5 });
        state = null;
      },
    };
    return state;
  }

  mkdirSync(pgliteDataDir, { recursive: true });
  const client = new PGlite(pgliteDataDir);
  await client.waitReady;
  const db = drizzlePglite(client, { schema });
  state = {
    db: db as unknown as Database,
    mode: "pglite",
    close: async () => {
      await client.close();
      state = null;
    },
  };
  return state;
}

export async function getDb(): Promise<Database> {
  return (await connectDb()).db;
}

export async function migrateDatabase(): Promise<DatabaseMode> {
  const { db, mode } = await connectDb();
  if (mode === "pglite") {
    await migratePglite(db as any, { migrationsFolder: migrationsDir });
  } else {
    await migratePostgres(db as any, { migrationsFolder: migrationsDir });
  }
  return mode;
}

export async function closeDb(): Promise<void> {
  if (state) await state.close();
}

export { schema };
export const dbPath = path.join(pgliteDataDir);
