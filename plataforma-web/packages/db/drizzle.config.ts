import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL?.trim() || "postgres://atelier:atelier@localhost:5432/atelier",
  },
  verbose: true,
  strict: true,
});
