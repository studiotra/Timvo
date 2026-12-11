"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { SlideOver } from "./slide-over";
import { addService, updateService } from "@/app/actions/services";
import type { ServiceListItem } from "@/types/database";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-foreground)] font-semibold rounded-lg disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
    >
      {pending ? "Saving..." : "Save"}
    </button>
  );
}

type ServiceSlideOverProps = {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  service?: ServiceListItem | null;
};

export function ServiceSlideOver({
  open,
  onClose,
  onSuccess,
  service,
}: ServiceSlideOverProps) {
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setError(null);
    const result = service
      ? await updateService(service.id, formData)
      : await addService(formData);
    if (result.error) {
      setError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(service ? "Service saved" : "Service added");
    onSuccess?.();
    onClose();
  }

  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title={service ? "Edit Service" : "Add Service"}
    >
      <form action={handleSubmit} className="flex h-full min-h-0 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Service Name *
            </label>
            <input
              name="name"
              defaultValue={service?.name}
              required
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
              placeholder="e.g. Design, Development"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Billing
            </label>
            <select
              name="billing_type"
              defaultValue={(service as { billing_type?: string })?.billing_type ?? "hourly"}
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <option value="hourly">Hourly rate</option>
              <option value="fixed">Fixed rate</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Rate
            </label>
            <input
              name="default_rate"
              type="number"
              step="0.01"
              min="0"
              defaultValue={service?.default_rate ?? ""}
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] font-mono focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
              placeholder="150"
              title="Hourly: $/hr. Fixed: flat amount per service."
            />
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Hourly: $/hr. Fixed: flat amount for the service.
            </p>
          </div>
          {error && <p className="text-sm text-[var(--danger-text)]">{error}</p>}
        </div>
        <div className="flex shrink-0 justify-end gap-3 border-t border-[var(--border)] p-5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[var(--border-control)] rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-card)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
          >
            Cancel
          </button>
          <SubmitButton />
        </div>
      </form>
    </SlideOver>
  );
}
