import type { Database } from "@atelier/db";
import { auditLogs } from "@atelier/db";

type AuditInput = {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  ip?: string;
};

/** El registro de auditoria nunca debe romper la operacion principal. */
export async function writeAudit(db: Database, input: AuditInput): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      userId: input.userId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? "",
      meta: input.meta ?? {},
      ip: input.ip ?? "",
    });
  } catch (error) {
    console.error("[audit] no se pudo registrar la actividad", error);
  }
}
