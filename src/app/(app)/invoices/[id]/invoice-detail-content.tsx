"use client";

import { toast } from "sonner";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { PrintInvoiceButton } from "@/components/print-invoice-button";
import { SendInvoiceButton } from "@/components/send-invoice-button";
import { EditInvoiceSlideOver } from "@/components/edit-invoice-slide-over";
import { updateInvoiceStatus, deleteInvoice } from "@/app/actions/invoices";
import { useTimezone } from "@/contexts/timezone-context";
import { formatDateOnly, formatInstantAsLocalDate, localToday } from "@/lib/dates";
import { invoiceNumberLabel } from "@/lib/invoices/number";

const STATUSES = ["draft", "sent", "paid", "overdue"] as const;

type InvoiceData = {
  id: string;
  status: string;
  total_amount: number;
  subtotal?: number;
  tax_rate?: number | null;
  tax_amount?: number;
  currency: string;
  issued_at: string;
  due_at: string;
  stripe_payment_url: string | null;
  stripe_session_id?: string | null;
  paid_at?: string | null;
  footer: string;
  terms_and_conditions: string;
  invoice_number?: number | null;
  invoice_prefix?: string | null;
  has_been_emailed?: boolean;
};

type ItemData = {
  id: string;
  description: string;
  quantity: number;
  unit_rate: number;
  amount: number;
  sort_order: number;
  time_log_id?: string | null;
};

type BusinessInfo = {
  name: string;
  logoUrl: string | null;
  phone: string | null;
  address: string | null;
};

type ClientInfo = {
  name?: string;
  email?: string;
  address?: string | null;
  phone_number?: string | null;
  business_phone?: string | null;
};

export function InvoiceDetailContent({
  businessInfo,
  invoice,
  client,
  project,
  items,
  isFixedProject = false,
}: {
  businessInfo: BusinessInfo;
  invoice: InvoiceData;
  client: ClientInfo | null;
  project: { name?: string } | null;
  items: ItemData[];
  isFixedProject?: boolean;
}) {
  const router = useRouter();
  const timezone = useTimezone();
  const [editOpen, setEditOpen] = useState(false);
  const [status, setStatus] = useState(invoice.status);
  const [statusUpdating, setStatusUpdating] = useState(false);
  // H10: ignore status changes until client hydration finishes
  const [statusReady, setStatusReady] = useState(false);

  useEffect(() => {
    setStatusReady(true);
  }, []);

  useEffect(() => {
    setStatus(invoice.status);
  }, [invoice.status]);

  async function handleStatusChange(newStatus: string) {
    if (!statusReady || statusUpdating) return;
    if (newStatus === status) return;

    if (newStatus === "overdue" && invoice.due_at) {
      const today = localToday(timezone);
      if (invoice.due_at > today) {
        toast.error("Cannot mark overdue while the due date is still in the future.");
        return;
      }
    }

    const ok = window.confirm(
      `Change status from ${status} to ${newStatus}?`
    );
    if (!ok) return;

    setStatusUpdating(true);
    const r = await updateInvoiceStatus(invoice.id, newStatus);
    setStatusUpdating(false);
    if (r?.error) {
      toast.error(r.error);
      return;
    }
    setStatus(newStatus);
    toast.success(`Status updated to ${newStatus}`);
    router.refresh();
  }

  async function handleDelete() {
    if (!confirm("Delete this invoice? This cannot be undone.")) return;
    const r = await deleteInvoice(invoice.id);
    if (r?.error) {
      toast.error(r.error);
      return;
    }
    toast.success("Invoice deleted");
    router.push("/invoices");
  }

  const statusStyles: Record<string, { backgroundColor: string; color: string }> = {
    draft: { backgroundColor: "var(--status-draft-bg)", color: "var(--status-draft-text)" },
    sent: { backgroundColor: "var(--status-sent-bg)", color: "var(--status-sent-text)" },
    paid: { backgroundColor: "var(--status-paid-bg)", color: "var(--status-paid-text)" },
    overdue: { backgroundColor: "var(--status-overdue-bg)", color: "var(--status-overdue-text)" },
  };
  const statusStyle = statusStyles[status] ?? statusStyles.draft;
  const footerText = invoice.footer?.trim() ?? "";
  const termsText = invoice.terms_and_conditions?.trim() ?? "";
  const displayNumber = invoiceNumberLabel(
    invoice.invoice_prefix,
    invoice.invoice_number
  );
  const clientPhone = client?.phone_number || client?.business_phone || null;
  const dateOpts = { year: "numeric" as const, month: "short" as const, day: "numeric" as const };

  return (
    <>
      <div
        id="invoice-print"
        className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-8 shadow-lg text-[var(--text-primary)]"
      >
        <div className="mb-8 flex items-start justify-between">
          <div>
            {businessInfo.logoUrl ? (
              <div className="relative h-12 w-32">
                <Image
                  src={businessInfo.logoUrl}
                  alt={businessInfo.name}
                  fill
                  className="object-contain object-left"
                  unoptimized
                />
              </div>
            ) : (
              <h1 className="text-2xl font-bold text-[var(--text-primary)]">{businessInfo.name}</h1>
            )}
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Invoice</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
              Invoice {displayNumber}
            </p>
            <select
              value={status}
              onChange={(e) => handleStatusChange(e.target.value)}
              disabled={!statusReady || statusUpdating}
              title={
                !statusReady
                  ? "Loading invoice…"
                  : statusUpdating
                    ? "Saving…"
                    : undefined
              }
              className="no-print mt-1 block rounded px-2 py-0.5 text-base pointer-fine:text-sm font-semibold uppercase border-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:outline-none disabled:opacity-60 disabled:cursor-wait"
              style={{
                backgroundColor: statusStyle.backgroundColor,
                color: statusStyle.color,
              }}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <span
              className="print-only mt-1 inline-block rounded px-2 py-0.5 text-xs font-semibold uppercase"
              style={{
                backgroundColor: statusStyle.backgroundColor,
                color: statusStyle.color,
              }}
            >
              {status}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1">
              Bill From
            </p>
            <p className="font-semibold text-[var(--text-primary)]">{businessInfo.name}</p>
            {(businessInfo.address || businessInfo.phone) && (
              <div className="mt-1 text-sm text-[var(--text-secondary)] space-y-0.5">
                {businessInfo.address && (
                  <p className="whitespace-pre-wrap">{businessInfo.address}</p>
                )}
                {businessInfo.phone && <p>{businessInfo.phone}</p>}
              </div>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1">
              Bill To
            </p>
            <p className="font-semibold text-[var(--text-primary)]">{client?.name ?? "—"}</p>
            <div className="mt-1 text-sm text-[var(--text-secondary)] space-y-0.5">
              {client?.email && <p>{client.email}</p>}
              {client?.address && (
                <p className="whitespace-pre-wrap">{client.address}</p>
              )}
              {clientPhone && <p>{clientPhone}</p>}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-8 mb-8 text-sm text-[var(--text-secondary)]">
          <span>Issued: {formatDateOnly(invoice.issued_at, dateOpts)}</span>
          <span>Due: {formatDateOnly(invoice.due_at, dateOpts)}</span>
          {invoice.paid_at && (
            <span>
              Paid:{" "}
              {formatDateOnly(formatInstantAsLocalDate(invoice.paid_at, timezone), dateOpts)}
            </span>
          )}
          {project?.name && <span>Project: {project.name}</span>}
        </div>

        <table className="w-full text-sm table-fixed">
          <thead>
            <tr className="border-b border-[var(--border-strong)]">
              <th className="text-left py-3 font-semibold text-[var(--text-secondary)] w-auto">
                Description
              </th>
              {!isFixedProject && (
                <>
                  <th className="text-right py-3 font-semibold text-[var(--text-secondary)] w-16 whitespace-nowrap">
                    Qty
                  </th>
                  <th className="text-right py-3 font-semibold text-[var(--text-secondary)] w-24 whitespace-nowrap">
                    Rate
                  </th>
                  <th className="text-right py-3 font-semibold text-[var(--text-secondary)] w-28 whitespace-nowrap">
                    Amount
                  </th>
                </>
              )}
              {isFixedProject && (
                <th className="text-right py-3 font-semibold text-[var(--text-secondary)] w-28 whitespace-nowrap">
                  Amount
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.id} className="border-b border-[var(--border)]">
                <td className="py-3 text-[var(--text-primary)] break-words pr-3 align-top">
                  {row.description}
                </td>
                {!isFixedProject && (
                  <>
                    <td className="py-3 text-right font-mono text-[var(--text-primary)] whitespace-nowrap align-top">
                      {row.quantity}
                    </td>
                    <td className="py-3 text-right font-mono text-[var(--text-primary)] whitespace-nowrap align-top">
                      {row.unit_rate != null ? `$${row.unit_rate.toFixed(2)}` : "—"}
                    </td>
                    <td className="py-3 text-right font-mono text-[var(--text-primary)] whitespace-nowrap align-top">
                      ${row.amount.toFixed(2)}
                    </td>
                  </>
                )}
                {isFixedProject && (
                  <td className="py-3 text-right font-mono text-[var(--text-primary)] whitespace-nowrap align-top">
                    {row.amount > 0 ? `$${row.amount.toFixed(2)}` : "—"}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end flex-col items-end gap-1">
          {invoice.tax_rate != null && invoice.tax_rate > 0 && invoice.subtotal != null && invoice.tax_amount != null && (
            <>
              <p className="text-sm text-[var(--text-secondary)]">
                Subtotal: {invoice.currency} ${invoice.subtotal.toFixed(2)}
              </p>
              <p className="text-sm text-[var(--text-secondary)]">
                Tax ({invoice.tax_rate}%): {invoice.currency} ${invoice.tax_amount.toFixed(2)}
              </p>
            </>
          )}
          <p className="text-xl font-bold font-serif text-[var(--text-primary)]">
            Total: {invoice.currency} ${invoice.total_amount.toFixed(2)}
            {invoice.tax_rate != null && invoice.tax_rate > 0 && (
              <span className="ml-2 text-xs font-sans font-normal text-[var(--text-muted)]">
                incl. tax
              </span>
            )}
          </p>
        </div>

        {(termsText || footerText) && (
          <div className="mt-8 pt-6 border-t border-[var(--border-strong)] text-sm text-[var(--text-secondary)] space-y-4">
            {termsText && (
              <div>
                <p className="font-semibold text-[var(--text-primary)] text-xs uppercase mb-1">
                  Terms & Conditions
                </p>
                <p className="whitespace-pre-wrap text-[var(--text-secondary)]">{termsText}</p>
              </div>
            )}
            {footerText && (
              <div>
                <p className="font-semibold text-[var(--text-primary)] text-xs uppercase mb-1">
                  Footer
                </p>
                <p className="whitespace-pre-wrap text-[var(--text-secondary)]">{footerText}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="no-print mt-6 flex flex-wrap gap-3 items-center">
        <PrintInvoiceButton />
        <SendInvoiceButton
          invoiceId={invoice.id}
          status={status as "draft" | "sent" | "paid" | "overdue"}
          paymentUrl={invoice.stripe_payment_url}
          hasBeenEmailed={!!invoice.has_been_emailed}
        />
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="px-4 py-2 border border-[var(--border-control)] rounded-lg text-[var(--text-primary)] text-sm font-semibold hover:bg-[var(--bg-card)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
        >
          Edit Invoice
        </button>
        <button
          type="button"
          onClick={handleDelete}
          className="px-4 py-2 text-[var(--red)] hover:opacity-90 text-sm font-semibold [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
        >
          Delete
        </button>
      </div>

      <EditInvoiceSlideOver
        open={editOpen}
        onClose={() => setEditOpen(false)}
        invoice={invoice}
        client={client}
        project={project}
        items={items}
        onSaved={() => {
          setEditOpen(false);
          toast.success("Invoice saved");
          router.refresh();
        }}
      />
    </>
  );
}
