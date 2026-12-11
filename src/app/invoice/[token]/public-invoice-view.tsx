"use client";

import Image from "next/image";
import { formatDateOnly } from "@/lib/dates";
import { canShowPublicPayButton } from "@/lib/invoices/client-link";
import { invoiceNumberLabel } from "@/lib/invoices/number";

type BusinessInfo = {
  name: string;
  logoUrl: string | null;
  phone: string | null;
  address: string | null;
};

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
  footer: string;
  terms_and_conditions: string;
  invoice_number?: number | null;
  invoice_prefix?: string | null;
};

type ItemData = {
  id: string;
  description: string;
  quantity: number;
  unit_rate: number;
  amount: number;
  sort_order: number;
};

type ClientInfo = {
  name?: string;
  email?: string;
  address?: string | null;
  phone_number?: string | null;
  business_phone?: string | null;
};

export function PublicInvoiceView({
  businessInfo,
  invoice,
  client,
  project,
  items,
  paidSuccess,
  isFixedProject = false,
}: {
  businessInfo: BusinessInfo;
  invoice: InvoiceData;
  client: ClientInfo | null;
  project: { name?: string } | null;
  items: ItemData[];
  paidSuccess?: boolean;
  isFixedProject?: boolean;
}) {
  const footerText = invoice.footer?.trim() ?? "";
  const termsText = invoice.terms_and_conditions?.trim() ?? "";
  const displayNumber = invoiceNumberLabel(
    invoice.invoice_prefix,
    invoice.invoice_number
  );
  const clientPhone = client?.phone_number || client?.business_phone || null;
  const dateOpts = { year: "numeric" as const, month: "short" as const, day: "numeric" as const };

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {paidSuccess && (
          <div className="mb-6 rounded-xl border border-[var(--success-border)] bg-[var(--success-bg)] px-6 py-4 text-center">
            <p className="font-semibold text-[var(--success-text)]">Payment successful</p>
            <p className="text-sm text-[var(--text-secondary)] mt-1">Thank you for your payment.</p>
          </div>
        )}

        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-8 print:border-0 print:bg-white">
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
              <span
                className={`mt-1 inline-block rounded px-2 py-0.5 text-xs font-semibold uppercase ${
                  invoice.status === "paid"
                    ? "bg-[var(--success-bg)] text-[var(--success-text)]"
                    : invoice.status === "overdue"
                      ? "bg-[var(--danger-bg)] text-[var(--danger-text)]"
                    : invoice.status === "sent"
                      ? "bg-[var(--warning-bg)] text-[var(--warning-text)]"
                      : "bg-[var(--border)] text-[var(--text-muted)]"
                }`}
              >
                {invoice.status}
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
                  {businessInfo.address && <p className="whitespace-pre-wrap">{businessInfo.address}</p>}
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
                  <p className="whitespace-pre-wrap text-[var(--text-secondary)]">
                    {termsText}
                  </p>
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

        {canShowPublicPayButton(invoice.status, invoice.stripe_payment_url) &&
          invoice.stripe_payment_url && (
          <div className="mt-8 text-center">
            <a
              href={invoice.stripe_payment_url}
              className="inline-block px-8 py-4 bg-[var(--success-solid)] hover:opacity-90 text-[var(--success-foreground)] font-semibold rounded-xl transition-colors [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
            >
              Pay Online
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
