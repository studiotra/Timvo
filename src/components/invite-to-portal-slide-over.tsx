"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { SlideOver } from "./slide-over";
import { inviteClientToPortal } from "@/app/actions/client-invites";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-foreground)] font-semibold rounded-lg disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
    >
      {pending ? "Sending..." : "Send invite"}
    </button>
  );
}

type InviteToPortalSlideOverProps = {
  clientId: string;
  clientName: string;
  open: boolean;
  onClose: () => void;
};

export function InviteToPortalSlideOver({
  clientId,
  clientName,
  open,
  onClose,
}: InviteToPortalSlideOverProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    const email = (formData.get("email") as string)?.trim();
    if (!email) {
      setError("Email is required");
      return;
    }
    setError(null);
    const result = await inviteClientToPortal(clientId, email);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.refresh();
    onClose();
  }

  return (
    <SlideOver open={open} onClose={onClose} title="Invite to portal">
      <form action={handleSubmit} className="flex h-full min-h-0 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <p className="text-sm text-[var(--text-secondary)]">
            Send an invite to view time records for <strong>{clientName}</strong>.
            They&apos;ll receive an email to set up their account.
          </p>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Email *
            </label>
            <input
              name="email"
              type="email"
              required
              placeholder="client@example.com"
              className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:outline-none"
            />
          </div>
          {error && <p className="text-sm text-[var(--danger-text)]">{error}</p>}
        </div>
        <div className="flex shrink-0 justify-end gap-3 border-t border-[var(--border)] p-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-control)] px-4 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-card)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
          >
            Cancel
          </button>
          <SubmitButton />
        </div>
      </form>
    </SlideOver>
  );
}
