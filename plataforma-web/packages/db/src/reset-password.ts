import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { closeDb, connectDb } from "./client";
import { loadEnv } from "./env";
import { users } from "./schema";

/**
 * Uso: pnpm reset:password -- correo@dominio.com [nueva-contrasena]
 * Si no se indica contrasena, genera una y la imprime.
 */
async function main() {
  loadEnv();
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Indica el correo del usuario: pnpm reset:password -- correo@dominio.com");
    process.exit(1);
  }

  let password = process.argv[3];
  const generated = !password;
  if (!password) {
    password = `Fg-${crypto.randomUUID().slice(0, 8)}-${crypto.randomUUID().slice(0, 4)}`;
  }
  if (password.length < 10) {
    console.error("La contrasena debe tener al menos 10 caracteres.");
    process.exit(1);
  }

  const { db } = await connectDb();
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    console.error(`No existe un usuario con el correo ${email}.`);
    await closeDb();
    process.exit(1);
  }

  await db
    .update(users)
    .set({ passwordHash: await hash(password, 12), active: true })
    .where(eq(users.id, user.id));

  console.log(`Contrasena actualizada para ${email}.`);
  if (generated) console.log(`Nueva contrasena: ${password}`);
  await closeDb();
}

main().catch(async (error) => {
  console.error(error);
  await closeDb().catch(() => {});
  process.exit(1);
});
