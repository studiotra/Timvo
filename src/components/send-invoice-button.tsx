"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { sendInvoice, resendInvoice } from "@/app/actions/send-invoice";

type Props = {
  invoiceId: string;
  status: "draft" | "sent" | "paid" | "overdue";
  paymentUrl: string | null;
  /** True when status is sent/overdue/paid — not based on view_token. */
  hasBeenEmailed?: boolean;
};

export function SendInvoiceButton({
  invoiceId,
  status,
  paymentUrl,
  hasBeenEmailed = false,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    setLoading(true);
    setError(null);
    const result = hasBeenEmailed
      ? await resendInvoice(invoiceId)
      : await sendInvoice(invoiceId);
    setLoading(false);
    if (result?.error) {
      setError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(
      hasBeenEmailed
        ? "Invoice resent to your client."
        : "Invoice sent! Your client will receive an email shortly."
    );
    router.refresh();
  }

  if (status === "paid") {
    return (
      <span className="rounded-lg bg-[var(--success-bg)] px-4 py-2 text-sm font-semibold text-[var(--success-text)]">
        Paid
      </span>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center justify-end gap-3">
        {paymentUrl && (status === "sent" || status === "overdue") && (
          <a
            href={paymentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={
              status === "overdue"
                ? "rounded-lg bg-[var(--warning-bg)] px-4 py-2 text-sm font-semibold text-[var(--warning-text)] hover:underline"
                : "rounded-lg bg-[var(--success-solid)] px-4 py-2 text-sm font-semibold text-[var(--success-foreground)] hover:opacity-90"
            }
          >
            Pay Online
          </a>
        )}
        <button
          type="button"
          onClick={() => void handleSend()}
          disabled={loading}
          className={
            hasBeenEmailed
              ? "rounded-lg border border-[var(--border-control)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--row-hover)] disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
              : "rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
          }
        >
          {loading
            ? hasBeenEmailed
              ? "Resending…"
              : "Sending…"
            : hasBeenEmailed
              ? "Resend email"
              : "Send"}
        </button>
        {(status === "sent" || status === "overdue") && (
          <span
            className={
              status === "overdue"
                ? "text-sm font-medium text-[var(--danger-text)]"
                : "text-sm text-[var(--text-muted)]"
            }
          >
            {status === "overdue" ? "Overdue" : "Sent"}
          </span>
        )}
      </div>
      {error && <p className="text-sm text-[var(--danger-text)]">{error}</p>}
    </div>
  );
}
