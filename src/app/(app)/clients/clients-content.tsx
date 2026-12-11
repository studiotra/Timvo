"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ClientSlideOver } from "@/components/client-slide-over";
import { deleteClient } from "@/app/actions/clients";
import { useTranslations } from "@/contexts/locale-context";
import type { ClientListItem } from "@/types/database";

const AVATAR_COLORS = [
  "linear-gradient(135deg,var(--accent),#818CF8)",
  "linear-gradient(135deg,#10B981,#34D399)",
  "linear-gradient(135deg,#F59E0B,#FBBF24)",
  "linear-gradient(135deg,#EC4899,#F472B6)",
];

const PROJECT_COLORS: Record<string, string> = {
  default: "#6b7280",
};

type ProjectRow = {
  id: string;
  name: string;
  clientId: string;
  clientName: string;
  hourly_rate: number | null;
  billing_type: string;
  status: string;
};

export function ClientsContent({
  clients,
  projects,
  onRefresh,
}: {
  clients: ClientListItem[];
  projects: ProjectRow[];
  onRefresh?: () => void;
}) {
  const [slideOpen, setSlideOpen] = useState(false);
  const [editing, setEditing] = useState<ClientListItem | null>(null);
  const [clientSearch, setClientSearch] = useState("");
  const [projectSearch, setProjectSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const t = useTranslations();

  const filteredClients = clientSearch.trim()
    ? clients.filter((c) =>
        c.name.toLowerCase().includes(clientSearch.trim().toLowerCase())
      )
    : clients;
  const filteredProjects = projectSearch.trim()
    ? projects.filter((p) =>
        p.name.toLowerCase().includes(projectSearch.trim().toLowerCase())
      )
    : projects;

  async function handleDelete(id: string) {
    if (!confirm("Delete this client? This cannot be undone.")) return;
    setDeletingId(id);
    const result = await deleteClient(id);
    setDeletingId(null);
    if (result?.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Client deleted");
    onRefresh?.();
  }

  function openAdd() {
    setEditing(null);
    setSlideOpen(true);
  }

  function openEdit(client: ClientListItem) {
    setEditing(client);
    setSlideOpen(true);
  }

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <div className="text-[13px] text-[var(--text-secondary)]">
            {filteredClients.length} {filteredClients.length === 1 ? t("clients.activeClient") : t("clients.activeClients")}
          </div>
          <input
            type="search"
            value={clientSearch}
            onChange={(e) => setClientSearch(e.target.value)}
            placeholder="Search clients…"
            aria-label="Search clients"
            className="rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-1.5 text-base pointer-fine:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>
        <button
          onClick={openAdd}
          className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-[12px] font-bold text-[var(--accent-foreground)] transition-all hover:-translate-y-px [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
        >
          + {t("clients.addClient")}
        </button>
      </div>

      <ClientSlideOver
        open={slideOpen}
        onClose={() => {
          setSlideOpen(false);
          setEditing(null);
        }}
        onSuccess={onRefresh}
        client={editing}
        showRetainerSchedule
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
        {filteredClients.map((client, i) => (
          <Link
            key={client.id}
            href={`/clients/${client.id}`}
            className="group rounded-[14px] border border-[var(--border)] bg-[var(--bg-card)] p-4 transition-all hover:-translate-y-px hover:border-[var(--accent-border)] hover:shadow-lg hover:shadow-black/20 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:items-center"
          >
            <div
              className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl text-[15px] font-extrabold text-white"
              style={{
                background:
                  AVATAR_COLORS[i % AVATAR_COLORS.length],
              }}
            >
              {client.name
                .split(" ")
                .map((w) => w[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div className="mb-1 text-[14px] font-bold tracking-tight text-[var(--text-primary)]">
              {client.name}
            </div>
            <div className="mb-3 text-xs font-medium text-[var(--text-muted)]">
              {client.email || "—"}
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-inset)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--text-secondary)]">
                {client.currency ?? "USD"}
              </span>
              <span className="rounded bg-[var(--success-bg)] px-2 py-0.5 text-xs font-bold text-[var(--success-text)]">
                ACTIVE
              </span>
            </div>
            <div className="mt-3 flex gap-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 [@media(hover:none)]:!opacity-100">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  openEdit(client);
                }}
                className="text-xs font-semibold text-[var(--accent-text)] hover:underline [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
              >
                {t("common.edit")}
              </button>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  handleDelete(client.id);
                }}
                disabled={deletingId === client.id}
                className="text-xs font-semibold text-[var(--danger-text)] hover:underline disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
              >
                {deletingId === client.id ? "Deleting…" : t("common.delete")}
              </button>
            </div>
          </Link>
        ))}
        <button
          onClick={openAdd}
          className="flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[14px] border border-dashed border-[var(--border-control)] transition-all hover:border-[var(--accent-border)] hover:bg-[var(--accent-bg)] hover:text-[var(--accent-text)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
        >
          <span className="text-2xl">+</span>
          <span className="text-[12px] font-semibold">{t("clients.newClient")}</span>
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)]">
          Projects
        </span>
        <input
          type="search"
          value={projectSearch}
          onChange={(e) => setProjectSearch(e.target.value)}
          placeholder="Search projects…"
          aria-label="Search projects"
          className="rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-1.5 text-base pointer-fine:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
      </div>
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]">
        {filteredProjects.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-[var(--text-secondary)] mb-1 font-medium">
              {filteredClients.length === 0 ? "No clients yet" : "No projects yet"}
            </p>
            <p className="text-sm text-[var(--text-muted)] mb-4 max-w-sm mx-auto">
              {filteredClients.length === 0
                ? "Add your first client to start tracking projects and time."
                : "Add a project to this client to track time and create invoices."}
            </p>
            {filteredClients.length === 0 ? (
              <button
                onClick={openAdd}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] transition-colors [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
              >
                + Add Client
              </button>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                Click a client above, then add a project from their page.
              </p>
            )}
          </div>
        ) : (
          filteredProjects.map((p, i) => (
            <Link
              key={p.id}
              href={`/clients/${p.clientId}/projects/${p.id}`}
              className={`flex items-center gap-3 px-5 py-3 transition-colors hover:bg-[var(--row-hover)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] ${
                i < filteredProjects.length - 1 ? "border-b border-[var(--divider)]" : ""
              }`}
            >
              <div
                className="h-2 w-2 flex-shrink-0 rounded-sm"
                style={{
                  background: PROJECT_COLORS[p.clientName] || PROJECT_COLORS.default,
                }}
              />
              <div className="flex-1">
                <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                  {p.name}
                </div>
                <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {p.clientName}
                </div>
              </div>
              <span className="font-mono text-[12px] font-medium text-[var(--text-secondary)]">
                {p.billing_type === "fixed" && p.hourly_rate
                  ? `$${Number(p.hourly_rate).toFixed(0)}`
                  : p.hourly_rate
                    ? `$${Number(p.hourly_rate)}/hr`
                    : "—"}
              </span>
              <span className="rounded px-1.5 py-0.5 text-xs font-bold uppercase text-[var(--text-muted)]">
                {p.billing_type}
              </span>
              <span
                className={`rounded px-2 py-0.5 text-xs font-bold ${
                  p.status === "active"
                    ? "bg-[var(--success-bg)] text-[var(--success-text)]"
                    : "bg-[var(--status-draft-bg)] text-[var(--status-draft-text)]"
                }`}
              >
                {p.status.toUpperCase()}
              </span>
            </Link>
          ))
        )}
      </div>
    </>
  );
}
