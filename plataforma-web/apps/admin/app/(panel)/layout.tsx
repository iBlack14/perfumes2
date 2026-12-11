import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/api";
import { AdminShell } from "@/components/admin-shell";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return <AdminShell user={user}>{children}</AdminShell>;
}
