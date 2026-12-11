"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { SlideOver } from "./slide-over";
import { addClient, updateClient } from "@/app/actions/clients";
import type { ClientListItem } from "@/types/database";
import { RetainerInvoiceScheduleFields } from "./retainer-invoice-schedule-fields";

import { CURRENCIES } from "@/lib/currencies";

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

type ClientFormValues = Pick<
  ClientListItem,
  | "id"
  | "name"
  | "email"
  | "tax_id"
  | "currency"
  | "address"
  | "phone_number"
  | "business_phone"
  | "extension"
  | "note"
  | "invoice_schedule_enabled"
  | "invoice_cadence"
  | "invoice_anchor_date"
  | "invoice_time"
  | "invoice_schedule_mode"
  | "invoice_reminder_days"
> & { status?: "active" | "archived"; project_count?: number };

type ClientSlideOverProps = {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  client?: ClientFormValues | null;
  hideStatus?: boolean;
  showRetainerSchedule?: boolean;
  onSave?: (formData: FormData) => Promise<{ error?: string }>;
};

export function ClientSlideOver({
  open,
  onClose,
  onSuccess,
  client,
  hideStatus = false,
  showRetainerSchedule = false,
  onSave,
}: ClientSlideOverProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setError(null);
    const result = onSave
      ? await onSave(formData)
      : client
        ? await updateClient(client.id, formData)
        : await addClient(formData);
    if (result.error) {
      setError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(client ? "Client saved" : "Client added");
    onSuccess?.();
    router.refresh();
    onClose();
  }

  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title={client ? "Edit Client" : "Add Client"}
    >
      <form key={client?.id ?? "new"} action={handleSubmit} className="flex h-full min-h-0 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Name *
            </label>
            <input
              name="name"
              defaultValue={client?.name}
              required
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
              placeholder="Acme Corp"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Email
            </label>
            <input
              name="email"
              type="email"
              defaultValue={client?.email ?? ""}
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
              placeholder="billing@acme.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Address
            </label>
            <textarea
              name="address"
              rows={2}
              defaultValue={client?.address ?? ""}
              placeholder="Street, City, State, ZIP"
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                Phone
              </label>
              <input
                name="phone_number"
                type="tel"
                defaultValue={client?.phone_number ?? ""}
                placeholder="(555) 123-4567"
                className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                Business Phone
              </label>
              <input
                name="business_phone"
                type="tel"
                defaultValue={client?.business_phone ?? ""}
                placeholder="(555) 987-6543"
                className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Extension
            </label>
            <input
              name="extension"
              type="text"
              defaultValue={client?.extension ?? ""}
              placeholder="e.g. 101"
              className="w-full max-w-[120px] px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Note
            </label>
            <textarea
              name="note"
              rows={3}
              defaultValue={client?.note ?? ""}
              placeholder="Internal notes about this client..."
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Tax ID
            </label>
            <input
              name="tax_id"
              defaultValue={client?.tax_id ?? ""}
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
              placeholder="Optional"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Currency
            </label>
            <select
              name="currency"
              defaultValue={client?.currency ?? "USD"}
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          {showRetainerSchedule && <RetainerInvoiceScheduleFields client={client} />}
          {client && !hideStatus && (
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                Status
              </label>
              <select
                name="status"
                defaultValue={client?.status ?? "active"}
                className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          )}
          {error && (
            <p className="text-sm text-[var(--danger-text)]">{error}</p>
          )}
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
