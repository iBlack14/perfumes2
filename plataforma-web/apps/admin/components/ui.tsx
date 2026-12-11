"use client";

import { useEffect, type ReactNode } from "react";
import { Check, Loader2, X } from "lucide-react";
import clsx from "clsx";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow ? <p className="micro text-muted">{eyebrow}</p> : null}
        <h1 className="font-display mt-2 text-[clamp(1.8rem,3vw,2.6rem)] leading-[1.05] tracking-tight">
          {title}
        </h1>
        {description ? <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  children,
  className,
  title,
  description,
  actions,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={clsx("admin-card", className)}>
      {title ? (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div>
            <h2 className="font-display text-lg tracking-tight">{title}</h2>
            {description ? <p className="mt-0.5 text-[11px] text-muted">{description}</p> : null}
          </div>
          {actions}
        </header>
      ) : null}
      {children}
    </section>
  );
}

const STATUS_STYLES: Record<string, string> = {
  pending: "border-brass/40 text-[#7a5c2e] bg-brass/10",
  confirmed: "border-sage/40 text-sage bg-sage/10",
  shipped: "border-[#33556b]/30 text-[#33556b] bg-[#33556b]/10",
  delivered: "border-sage/40 text-sage bg-sage/10",
  cancelled: "border-oxblood/30 text-oxblood bg-oxblood/5",
  new: "border-brass/40 text-[#7a5c2e] bg-brass/10",
  contacted: "border-[#33556b]/30 text-[#33556b] bg-[#33556b]/10",
  closed: "border-line text-muted bg-black/[0.03]",
  published: "border-sage/40 text-sage bg-sage/10",
  draft: "border-brass/40 text-[#7a5c2e] bg-brass/10",
  archived: "border-line text-muted bg-black/[0.03]",
  active: "border-sage/40 text-sage bg-sage/10",
  owner: "border-ink/20 text-ink bg-ink/5",
  admin: "border-brass/40 text-[#7a5c2e] bg-brass/10",
  editor: "border-[#33556b]/30 text-[#33556b] bg-[#33556b]/10",
  viewer: "border-line text-muted bg-black/[0.03]",
};

export function Badge({ status, children }: { status?: string; children?: ReactNode }) {
  const key = status ?? "";
  return (
    <span className={clsx("admin-badge", STATUS_STYLES[key] ?? "border-line text-muted")}>
      {children ?? status}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx("h-4 w-4 animate-spin", className)} strokeWidth={2} />;
}

export function Notice({
  tone = "success",
  children,
  onClose,
}: {
  tone?: "success" | "error" | "info";
  children: ReactNode;
  onClose?: () => void;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={clsx(
        "flex items-start justify-between gap-3 border p-3 text-[12px] leading-relaxed",
        tone === "success" && "border-sage/30 bg-sage/10 text-sage",
        tone === "error" && "border-oxblood/30 bg-oxblood/5 text-oxblood",
        tone === "info" && "border-line bg-black/[0.02] text-ink-soft",
      )}
    >
      <span className="flex items-start gap-2">
        {tone === "success" ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : null}
        <span>{children}</span>
      </span>
      {onClose ? (
        <button type="button" onClick={onClose} aria-label="Cerrar aviso" className="shrink-0 opacity-60 hover:opacity-100">
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <p className="font-display text-xl tracking-tight">{title}</p>
      {text ? <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">{text}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-label="Cerrar"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={clsx(
          "relative max-h-[92vh] w-full overflow-y-auto border border-line bg-panel shadow-2xl",
          wide ? "sm:max-w-4xl" : "sm:max-w-xl",
        )}
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-panel px-5 py-4">
          <div>
            <h2 className="font-display text-xl tracking-tight">{title}</h2>
            {description ? <p className="mt-1 text-[11.5px] text-muted">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-line hover:border-ink"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="px-5 py-5">{children}</div>
        {footer ? (
          <footer className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-line bg-panel px-5 py-3">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}

export function ConfirmButton({
  onConfirm,
  children,
  className,
  message = "¿Confirmas esta acción?",
  disabled,
}: {
  onConfirm: () => void | Promise<void>;
  children: ReactNode;
  className?: string;
  message?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={clsx("admin-btn admin-btn-xs admin-btn-danger", className)}
      onClick={() => {
        if (window.confirm(message)) void onConfirm();
      }}
    >
      {children}
    </button>
  );
}
