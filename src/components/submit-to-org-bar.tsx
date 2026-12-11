"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { submitTimeLogsToOrg } from "@/app/actions/org-timesheets";
import { type ContractorOrgOption } from "@/app/actions/organizations";

export function SubmitToOrgBar({
  organizations,
  selectedLogIds,
  onClearSelection,
}: {
  organizations: ContractorOrgOption[];
  selectedLogIds: string[];
  onClearSelection?: () => void;
}) {
  const router = useRouter();
  const [orgId, setOrgId] = useState(organizations[0]?.id ?? "");
  const [busy, setBusy] = useState(false);

  if (organizations.length === 0) return null;

  async function handleSubmit() {
    if (!orgId || selectedLogIds.length === 0) {
      toast.error("Select time logs and an organization");
      return;
    }
    setBusy(true);
    const result = await submitTimeLogsToOrg(selectedLogIds, orgId);
    setBusy(false);
    if (result.error) toast.error(result.error);
    else {
      toast.success(`Submitted ${result.submitted} log(s) for agency review`);
      onClearSelection?.();
      router.refresh();
    }
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] px-4 py-3">
      <span className="text-sm font-medium text-[var(--text-primary)]">
        Submit to organization
      </span>
      <select
        value={orgId}
        onChange={(e) => setOrgId(e.target.value)}
        className="rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-1.5 text-base pointer-fine:text-sm"
      >
        {organizations.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={busy || selectedLogIds.length === 0}
        onClick={handleSubmit}
        className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--accent-foreground)] disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
      >
        {busy
          ? "Submitting…"
          : selectedLogIds.length
            ? `Submit ${selectedLogIds.length} selected`
            : "Select logs below"}
      </button>
      <span className="text-xs text-[var(--text-muted)]">
        Selected logs go to the agency Timesheets page for review
      </span>
    </div>
  );
}
