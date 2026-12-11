import { closeDb, loadEnv, migrateDatabase } from "./index";

async function main() {
  loadEnv();
  const mode = await migrateDatabase();
  console.log(`Migraciones aplicadas sobre ${mode}.`);
  await closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
