import { getSessionUser, apiServer } from "@/lib/api";
import { UsersManager } from "@/components/users-manager";
import { PageHeader, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

type AdminUser = Parameters<typeof UsersManager>[0]["initialUsers"][number];

export default async function UsersPage() {
  const actor = await getSessionUser();

  if (!actor || (actor.role !== "owner" && actor.role !== "admin")) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Sistema" title="Usuarios y permisos" />
        <Panel>
          <div className="p-6">
            <p className="font-display text-xl tracking-tight">Acceso restringido.</p>
            <p className="mt-2 text-[12.5px] text-muted">
              Solo propietarios y administradores pueden gestionar el equipo.
            </p>
          </div>
        </Panel>
      </div>
    );
  }

  const data = await apiServer<{ users: AdminUser[] }>("/api/admin/users");
  return <UsersManager initialUsers={data.users} actor={actor} />;
}
