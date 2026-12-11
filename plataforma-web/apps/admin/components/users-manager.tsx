"use client";

import { useEffect, useState } from "react";
import { KeyRound, Loader2, Pencil, Plus, ShieldCheck, Trash2, UserX } from "lucide-react";
import type { SessionUser, UserRole } from "@atelier/shared";
import { ROLE_LABELS } from "@atelier/shared";
import { apiClient, errorMessage } from "@/lib/client";
import { Badge, ConfirmButton, EmptyState, Modal, Notice, PageHeader, Panel } from "@/components/ui";
import { formatDateTime } from "@/lib/format";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  activeSessions: number;
};

type Draft = {
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  password: string;
};

const EMPTY: Draft = { name: "", email: "", role: "editor", active: true, password: "" };

const ROLE_ORDER: UserRole[] = ["owner", "admin", "editor", "viewer"];

const ROLE_HELP: Record<UserRole, string> = {
  owner: "Control total, incluida la gestión de administradores.",
  admin: "Catálogo, contenido, pedidos, multimedia y usuarios.",
  editor: "Catálogo, contenido, pedidos y multimedia.",
  viewer: "Solo puede consultar, sin modificar nada.",
};

export function UsersManager({
  initialUsers,
  actor,
}: {
  initialUsers: AdminUser[];
  actor: SessionUser;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [generated, setGenerated] = useState<{ name: string; password: string } | null>(null);
  const [busyId, setBusyId] = useState("");

  const isOwner = actor.role === "owner";

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function reload() {
    const data = await apiClient<{ users: AdminUser[] }>("/api/admin/users");
    setUsers(data.users);
  }

  async function save() {
    if (!editing || saving) return;
    setError("");

    if (editing.name.trim().length < 2) return setError("El nombre debe tener al menos 2 caracteres");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editing.email.trim())) return setError("Introduce un correo válido");
    if (!editing.id && editing.password.length < 10) {
      return setError("La contraseña inicial debe tener al menos 10 caracteres");
    }
    if (editing.id && editing.password && editing.password.length < 10) {
      return setError("La nueva contraseña debe tener al menos 10 caracteres");
    }

    setSaving(true);
    try {
      const body = {
        name: editing.name.trim(),
        email: editing.email.trim().toLowerCase(),
        role: editing.role,
        active: editing.active,
        ...(editing.password ? { password: editing.password } : {}),
      };

      if (editing.id) {
        await apiClient(`/api/admin/users/${editing.id}`, { method: "PUT", body });
        setNotice("Usuario actualizado.");
      } else {
        await apiClient("/api/admin/users", { method: "POST", body });
        setNotice("Usuario creado. Comparte la contraseña por un canal seguro.");
      }
      setEditing(null);
      await reload();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function resetPassword(user: AdminUser) {
    if (
      !window.confirm(
        `¿Generar una contraseña temporal para ${user.name}? Se cerrarán todas sus sesiones activas.`,
      )
    ) {
      return;
    }
    setBusyId(user.id);
    setError("");
    try {
      const data = await apiClient<{ password?: string }>(`/api/admin/users/${user.id}/reset-password`, {
        method: "POST",
        body: {},
      });
      setGenerated({ name: user.name, password: data.password ?? "(definida manualmente)" });
      await reload();
    } catch (resetError) {
      setError(errorMessage(resetError));
    } finally {
      setBusyId("");
    }
  }

  async function remove(user: AdminUser) {
    setError("");
    try {
      await apiClient(`/api/admin/users/${user.id}`, { method: "DELETE" });
      setNotice("Usuario eliminado.");
      await reload();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  const roleOptions = ROLE_ORDER.filter((role) => isOwner || role === "editor" || role === "viewer");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sistema"
        title="Usuarios y permisos"
        description="Gestiona quién puede entrar al panel y qué puede modificar. Cada acción queda registrada en la actividad."
        actions={
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => setEditing({ ...EMPTY })}>
            <Plus className="h-3.5 w-3.5" /> Nuevo usuario
          </button>
        }
      />

      {notice ? <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice> : null}
      {error && !editing ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}

      <Panel>
        {users.length === 0 ? (
          <EmptyState title="Sin usuarios" text="Crea el primer usuario del equipo." />
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Persona</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Sesiones</th>
                  <th>Último acceso</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isSelf = user.id === actor.id;
                  return (
                    <tr key={user.id}>
                      <td>
                        <p className="font-medium">
                          {user.name}
                          {isSelf ? <span className="ml-2 text-[9px] uppercase tracking-[0.12em] text-muted">Tú</span> : null}
                        </p>
                        <p className="text-[10.5px] text-muted">{user.email}</p>
                      </td>
                      <td>
                        <Badge status={user.role}>{ROLE_LABELS[user.role]}</Badge>
                      </td>
                      <td>
                        <span className={`admin-badge ${user.active ? "border-sage/40 bg-sage/10 text-sage" : "border-oxblood/30 bg-oxblood/5 text-oxblood"}`}>
                          {user.active ? "Activo" : "Desactivado"}
                        </span>
                      </td>
                      <td className="tabular-nums">{user.activeSessions}</td>
                      <td className="whitespace-nowrap text-muted">{formatDateTime(user.lastLoginAt)}</td>
                      <td>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            className="admin-btn admin-btn-xs"
                            onClick={() =>
                              setEditing({
                                id: user.id,
                                name: user.name,
                                email: user.email,
                                role: user.role,
                                active: user.active,
                                password: "",
                              })
                            }
                            disabled={!isOwner && (user.role === "owner" || user.role === "admin")}
                          >
                            <Pencil className="h-3 w-3" /> Editar
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn-xs"
                            onClick={() => void resetPassword(user)}
                            disabled={busyId === user.id || (!isOwner && (user.role === "owner" || user.role === "admin"))}
                          >
                            {busyId === user.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <KeyRound className="h-3 w-3" />}
                            Contraseña
                          </button>
                          <ConfirmButton
                            onConfirm={() => remove(user)}
                            message={`¿Eliminar la cuenta de ${user.name}? Esta acción no se puede deshacer.`}
                            disabled={isSelf || (!isOwner && (user.role === "owner" || user.role === "admin"))}
                          >
                            <Trash2 className="h-3 w-3" />
                          </ConfirmButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ROLE_ORDER.map((role) => (
          <div key={role} className="admin-card p-4">
            <p className="micro text-muted">{ROLE_LABELS[role]}</p>
            <p className="mt-2 text-[11.5px] leading-relaxed text-ink-soft">{ROLE_HELP[role]}</p>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-muted">
        Solo el propietario puede crear o modificar administradores. Las contraseñas se guardan con hash y nunca se
        muestran después de crearlas.
      </p>

      <Modal
        open={Boolean(editing)}
        onClose={() => {
          setEditing(null);
          setError("");
        }}
        title={editing?.id ? "Editar usuario" : "Nuevo usuario"}
        description={editing?.id ? "Los cambios de rol o contraseña cierran sus sesiones activas." : "La contraseña se define una vez y no se puede consultar después."}
        footer={
          <>
            <button type="button" className="admin-btn" onClick={() => setEditing(null)}>
              Cancelar
            </button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={() => void save()} disabled={saving}>
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </>
        }
      >
        {editing ? (
          <div className="space-y-4">
            {error ? <Notice tone="error">{error}</Notice> : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="admin-label" htmlFor="user-name">Nombre *</label>
                <input
                  id="user-name"
                  className="admin-input"
                  value={editing.name}
                  onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                  maxLength={120}
                />
              </div>
              <div>
                <label className="admin-label" htmlFor="user-email">Correo *</label>
                <input
                  id="user-email"
                  type="email"
                  className="admin-input"
                  value={editing.email}
                  onChange={(event) => setEditing({ ...editing, email: event.target.value })}
                  maxLength={180}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="admin-label" htmlFor="user-role">Rol</label>
                <select
                  id="user-role"
                  className="admin-input"
                  value={editing.role}
                  onChange={(event) => setEditing({ ...editing, role: event.target.value as UserRole })}
                  disabled={!isOwner && editing.role !== "editor" && editing.role !== "viewer"}
                >
                  {roleOptions.map((role) => (
                    <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                  ))}
                  {!roleOptions.includes(editing.role) ? (
                    <option value={editing.role}>{ROLE_LABELS[editing.role]}</option>
                  ) : null}
                </select>
                <p className="field-help">{ROLE_HELP[editing.role]}</p>
              </div>
              <div>
                <label className="admin-label" htmlFor="user-password">
                  {editing.id ? "Nueva contraseña (opcional)" : "Contraseña inicial *"}
                </label>
                <input
                  id="user-password"
                  type="password"
                  className="admin-input"
                  value={editing.password}
                  onChange={(event) => setEditing({ ...editing, password: event.target.value })}
                  autoComplete="new-password"
                  minLength={10}
                />
                <p className="field-help">Mínimo 10 caracteres. Déjalo vacío para no cambiarla.</p>
              </div>
            </div>

            <label className="flex items-center gap-2.5 border border-line bg-surface px-3 py-2 text-[12px]">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(event) => setEditing({ ...editing, active: event.target.checked })}
                className="h-3.5 w-3.5 accent-[var(--ink)]"
              />
              <ShieldCheck className="h-3.5 w-3.5 text-sage" /> Cuenta activa (puede iniciar sesión)
            </label>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(generated)}
        onClose={() => setGenerated(null)}
        title="Contraseña temporal generada"
        description="Cópiala ahora. No volverá a mostrarse."
        footer={
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => setGenerated(null)}>
            Entendido
          </button>
        }
      >
        {generated ? (
          <div className="space-y-3">
            <p className="text-[12px] text-ink-soft">
              Nueva contraseña para <strong>{generated.name}</strong>:
            </p>
            <div className="flex items-center gap-2 border border-line bg-surface px-3 py-3">
              <code className="flex-1 select-all font-mono text-[14px] tracking-wide">{generated.password}</code>
              <button
                type="button"
                className="admin-btn admin-btn-xs"
                onClick={() => void navigator.clipboard.writeText(generated.password)}
              >
                Copiar
              </button>
            </div>
            <p className="flex items-start gap-2 text-[11px] text-muted">
              <UserX className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Compártela por un canal seguro. Todas las sesiones anteriores de este usuario fueron cerradas.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
