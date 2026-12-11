import type { SiteSettings } from "@atelier/shared";
import { apiServer } from "@/lib/api";
import { SettingsForm } from "@/components/settings-form";
import { PageHeader, Panel } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  try {
    const data = await apiServer<{ data: SiteSettings; draftData: SiteSettings | null; hasDraft: boolean }>(
      "/api/admin/content/settings",
    );
    const currentSettings = data.draftData ?? data.data;
    const isLegacyBrand = currentSettings.brand.name === "Fragnifique";
    const initialSettings: SiteSettings = {
      ...currentSettings,
      brand: {
        ...currentSettings.brand,
        name: isLegacyBrand ? "Oasis Perfúm" : currentSettings.brand.name,
        logo: currentSettings.brand.logo || "/oasis-perfum.webp",
        favicon: currentSettings.brand.favicon || "/oasis-icon.png",
      },
      seo: {
        ...currentSettings.seo,
        titleTemplate: currentSettings.seo.titleTemplate.replaceAll("Fragnifique", "Oasis Perfúm"),
      },
    };
    return <SettingsForm initialSettings={initialSettings} hasDraft={data.hasDraft} />;
  } catch (error) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Contenido" title="Configuración del sitio" />
        <Panel>
          <div className="p-6">
            <p className="font-display text-xl tracking-tight">No tienes acceso a esta sección.</p>
            <p className="mt-2 text-[12.5px] text-muted">
              Solo propietarios y administradores pueden editar la configuración global. {(error as Error).message}
            </p>
          </div>
        </Panel>
      </div>
    );
  }
}
