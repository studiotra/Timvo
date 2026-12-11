"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ClientSlideOver } from "@/components/client-slide-over";
import { SlideOver } from "@/components/slide-over";
import { updateOrgClient, type OrgClientRow } from "@/app/actions/organizations";
import { addOrgProject, updateOrgProject, type OrgProjectRow } from "@/app/actions/org-projects";
import { canManageOrgClients } from "@/lib/org/roles";
import { ArchivedBadge, OrgClientActions } from "../org-client-actions";
import { ProjectContractorsPanel } from "./project-contractors-panel";

export function OrgClientDetailContent({
  client,
  role,
  projects,
}: {
  client: OrgClientRow;
  role: string;
  projects: OrgProjectRow[];
}) {
  const router = useRouter();
  const canManage = canManageOrgClients(role);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addFormKey, setAddFormKey] = useState(0);
  const clientId = client.id;
  const closeAdd = useCallback(() => setAddOpen(false), []);

  async function handleAddProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const formData = new FormData(e.currentTarget);
    const result = await addOrgProject(clientId, formData);
    setBusy(false);
    if (result.error) toast.error(result.error);
    else {
      toast.success("Project added");
      setAddOpen(false);
      setAddFormKey((key) => key + 1);
      router.refresh();
    }
  }

  async function handleUpdateProject(projectId: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const formData = new FormData(e.currentTarget);
    const result = await updateOrgProject(projectId, formData);
    setBusy(false);
    if (result.error) toast.error(result.error);
    else {
      toast.success("Project updated");
      setEditingId(null);
      router.refresh();
    }
  }

  return (
    <div>
      <Link href="/org/clients" className="text-sm text-[var(--text-secondary)] hover:text-[var(--accent-text)]">
        ← Clients
      </Link>
      <div className="mt-4 mb-2 flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{client.name}</h1>
          {client.status === "archived" && <ArchivedBadge />}
        </div>
        {canManage && (
          <OrgClientActions
            client={client}
            align="right"
            onEdit={() => setEditing(true)}
            onChanged={() => router.refresh()}
            onDeleted={() => router.push("/org/clients")}
          />
        )}
      </div>
      <p className="mb-6 text-sm text-[var(--text-secondary)]">
        End client — add projects and retainers, then assign contractor shared tracking on
        Assignments.
        {client.email ? ` · ${client.email}` : ""}
      </p>
      <ClientSlideOver
        open={editing}
        onClose={() => setEditing(false)}
        onSuccess={() => router.refresh()}
        client={client}
        hideStatus
        onSave={async (formData) =>
          updateOrgClient(client.id, {
            name: String(formData.get("name") ?? ""),
            email: (formData.get("email") as string) || null,
            tax_id: (formData.get("tax_id") as string) || null,
            currency: (formData.get("currency") as string) || "USD",
            address: (formData.get("address") as string) || null,
            phone_number: (formData.get("phone_number") as string) || null,
            business_phone: (formData.get("business_phone") as string) || null,
            extension: (formData.get("extension") as string) || null,
            note: (formData.get("note") as string) || null,
          })
        }
      />

      <SlideOver open={addOpen} onClose={closeAdd} title="Add project">
        <form key={addFormKey} onSubmit={handleAddProject} className="flex h-full min-h-0 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            <input
              name="name"
              required
              placeholder="Project name"
              className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
            />
            <select
              name="billing_type"
              className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
            >
              <option value="hourly">Hourly</option>
              <option value="fixed">Fixed fee</option>
            </select>
            <input
              name="bill_rate"
              type="number"
              step="0.01"
              placeholder="Bill rate ($/hr)"
              className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
            />
            <input
              name="agreed_fee"
              type="number"
              step="0.01"
              placeholder="Agreed fee (fixed)"
              className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
            />
            <input
              name="retainer_hours"
              type="number"
              step="0.1"
              placeholder="Retainer hours"
              className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
            />
            <input
              name="retainer_amount"
              type="number"
              step="0.01"
              placeholder="Retainer amount ($)"
              className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
            />
            <input
              name="alert_threshold_pct"
              type="number"
              min={0}
              max={100}
              defaultValue={80}
              placeholder="Alert at % of retainer"
              className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
            />
          </div>
          <div className="border-t border-[var(--border)] p-5">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
            >
              Add project
            </button>
          </div>
        </form>
      </SlideOver>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase text-[var(--text-muted)]">Projects</h2>
        {canManage && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
          >
            Add project
          </button>
        )}
      </div>
      {projects.length === 0 ? (
        <p className="text-[var(--text-muted)]">No projects yet.</p>
      ) : (
        <div className="space-y-3">
          {projects.map((p) => {
            const pct =
              p.retainer_hours && p.retainer_hours > 0
                ? Math.round((p.usedHours / p.retainer_hours) * 100)
                : null;
            return (
              <div
                key={p.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/org/clients/${clientId}/projects/${p.id}`}
                      className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-text)]"
                    >
                      {p.name}
                    </Link>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {p.billing_type}
                      {p.bill_rate != null ? ` · $${p.bill_rate}/hr bill` : ""}
                      {p.agreed_fee != null ? ` · $${p.agreed_fee} fee` : ""}
                      {p.retainer_hours != null ? ` · ${p.retainer_hours}h retainer` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs capitalize text-[var(--text-secondary)]">{p.status}</span>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => setEditingId(editingId === p.id ? null : p.id)}
                        className="text-xs font-semibold text-[var(--accent-text)] hover:underline [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                      >
                        {editingId === p.id ? "Cancel" : "Edit"}
                      </button>
                    )}
                  </div>
                </div>
                {editingId === p.id && (
                  <form
                    onSubmit={(e) => handleUpdateProject(p.id, e)}
                    className="mt-4 grid gap-3 border-t border-[var(--border)] pt-4 sm:grid-cols-2"
                  >
                    <input
                      name="name"
                      required
                      defaultValue={p.name}
                      placeholder="Project name"
                      className="rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
                    />
                    <select
                      name="billing_type"
                      defaultValue={p.billing_type}
                      className="rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
                    >
                      <option value="hourly">Hourly</option>
                      <option value="fixed">Fixed fee</option>
                    </select>
                    <select
                      name="status"
                      defaultValue={p.status}
                      className="rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
                    >
                      <option value="active">Active</option>
                      <option value="archived">Archived</option>
                    </select>
                    <input
                      name="bill_rate"
                      type="number"
                      step="0.01"
                      defaultValue={p.bill_rate ?? ""}
                      placeholder="Bill rate ($/hr)"
                      className="rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
                    />
                    <input
                      name="agreed_fee"
                      type="number"
                      step="0.01"
                      defaultValue={p.agreed_fee ?? ""}
                      placeholder="Agreed fee (fixed)"
                      className="rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
                    />
                    <input
                      name="retainer_hours"
                      type="number"
                      step="0.1"
                      defaultValue={p.retainer_hours ?? ""}
                      placeholder="Retainer hours"
                      className="rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
                    />
                    <input
                      name="retainer_amount"
                      type="number"
                      step="0.01"
                      defaultValue={p.retainer_amount ?? ""}
                      placeholder="Retainer amount ($)"
                      className="rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
                    />
                    <input
                      name="alert_threshold_pct"
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={p.alert_threshold_pct ?? 80}
                      placeholder="Alert at % of retainer"
                      className="rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm"
                    />
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        disabled={busy}
                        className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                      >
                        Save project
                      </button>
                    </div>
                  </form>
                )}
                {pct != null && (
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-xs text-[var(--text-secondary)]">
                      <span>{p.usedHours.toFixed(1)}h used</span>
                      <span className={pct >= (p.alert_threshold_pct ?? 80) ? "text-[var(--warning-text)]" : ""}>
                        {pct}% of retainer
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-app)]">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 100
                            ? "bg-[var(--red)]"
                            : pct >= (p.alert_threshold_pct ?? 80)
                              ? "bg-[var(--amber)]"
                              : "bg-[var(--success)]"
                        }`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>
                )}
                <ProjectContractorsPanel
                  projectId={p.id}
                  contractors={p.contractors}
                  canManage={canManage}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
