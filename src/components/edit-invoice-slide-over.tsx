"use client";

import { useState, useEffect } from "react";
import { SlideOver } from "./slide-over";
import { updateInvoice } from "@/app/actions/invoices";
import {
  computeInvoiceMoney,
  isZeroMoneyTotal,
  lineAmount,
} from "@/lib/invoices/money";
import { localToday } from "@/lib/dates";
import { useTimezone } from "@/contexts/timezone-context";

type InvoiceData = {
  id: string;
  status: string;
  total_amount: number;
  currency: string;
  issued_at: string;
  due_at: string;
  footer: string;
  terms_and_conditions: string;
  tax_rate?: number | null;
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

export function EditInvoiceSlideOver({
  open,
  onClose,
  invoice,
  client,
  project,
  items,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  invoice: InvoiceData;
  client: { name?: string; email?: string } | null;
  project: { name?: string } | null;
  items: ItemData[];
  onSaved: () => void;
}) {
  const timezone = useTimezone();
  const [status, setStatus] = useState(invoice.status);
  const [issuedAt, setIssuedAt] = useState(invoice.issued_at);
  const [dueAt, setDueAt] = useState(invoice.due_at);
  const [footer, setFooter] = useState(invoice.footer);
  const [terms, setTerms] = useState(invoice.terms_and_conditions);
  const [taxRateInput, setTaxRateInput] = useState(
    invoice.tax_rate != null && invoice.tax_rate > 0 ? String(invoice.tax_rate) : ""
  );
  const [manualItems, setManualItems] = useState<ItemData[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStatus(invoice.status);
      setIssuedAt(invoice.issued_at);
      setDueAt(invoice.due_at);
      setFooter(invoice.footer);
      setTerms(invoice.terms_and_conditions);
      setTaxRateInput(
        invoice.tax_rate != null && invoice.tax_rate > 0 ? String(invoice.tax_rate) : ""
      );
      setManualItems(
        items.map((item) => ({
          ...item,
          amount: lineAmount(item.quantity, item.unit_rate),
        }))
      );
      setError(null);
      setSubmitting(false);
    }
  }, [open, invoice, items]);

  function isLockedLine(item: ItemData) {
    return !!item.time_log_id;
  }

  function addItem() {
    setManualItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        description: "",
        quantity: 1,
        unit_rate: 0,
        amount: 0,
        sort_order: prev.length,
        time_log_id: null,
      },
    ]);
  }
  function removeItem(id: string) {
    setManualItems((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target && isLockedLine(target)) return prev;
      return prev.filter((m) => m.id !== id);
    });
  }
  function updateItem(id: string, field: keyof ItemData, value: string | number) {
    setManualItems((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        if (isLockedLine(m)) return m;
        const next = { ...m, [field]: value };
        if (field === "quantity" || field === "unit_rate") {
          next.amount = lineAmount(Number(next.quantity), Number(next.unit_rate));
        }
        return next;
      })
    );
  }

  const parsedTaxRate = (() => {
    const n = parseFloat(taxRateInput);
    return !isNaN(n) && n > 0 ? n : null;
  })();

  const money = computeInvoiceMoney(
    manualItems.map((m) => ({
      quantity: m.quantity,
      unit_rate: m.unit_rate,
      amount: lineAmount(m.quantity, m.unit_rate),
    })),
    parsedTaxRate,
    { recomputeFromQtyRate: true }
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const valid = manualItems.filter(
      (m) =>
        m.description.trim() &&
        Number.isFinite(m.quantity) &&
        Number.isFinite(m.unit_rate)
    );
    if (valid.length === 0) {
      setError("Add at least one line item.");
      return;
    }
    if (status === "overdue" && isZeroMoneyTotal(money.total)) {
      setError("A $0 invoice cannot be marked overdue.");
      return;
    }
    if (status === "overdue" && dueAt && dueAt > localToday(timezone)) {
      setError("Cannot mark overdue while the due date is still in the future.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const formData = new FormData();
    formData.set("invoice_id", invoice.id);
    formData.set("status", status);
    formData.set("issued_at", issuedAt);
    formData.set("due_at", dueAt);
    formData.set("footer", footer);
    formData.set("terms_and_conditions", terms);
    formData.set("tax_rate", taxRateInput);
    formData.set(
      "manual_items",
      JSON.stringify(
        valid.map((m) => ({
          id: m.id,
          description: m.description.trim(),
          quantity: m.quantity,
          unit_rate: m.unit_rate,
          amount: lineAmount(m.quantity, m.unit_rate),
        }))
      )
    );
    const result = await updateInvoice(formData);
    setSubmitting(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    onSaved();
  }

  const lockedCount = manualItems.filter(isLockedLine).length;

  return (
    <SlideOver open={open} onClose={onClose} title="Edit Invoice">
      <form onSubmit={handleSubmit} noValidate className="flex h-full min-h-0 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <p
              className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-sm text-[var(--danger-text)]"
              role="alert"
            >
              {error}
            </p>
          )}
          <p className="text-sm text-[var(--text-muted)]">
            Client: {client?.name ?? "—"} · Project: {project?.name ?? "—"}
          </p>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)]"
            >
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                Issued date
              </label>
              <input
                type="date"
                value={issuedAt}
                onChange={(e) => setIssuedAt(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                Due date
              </label>
              <input
                type="date"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Tax (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={taxRateInput}
              onChange={(e) => setTaxRateInput(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] font-mono"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-[var(--text-secondary)]">
                Line items
              </label>
              <button type="button" onClick={addItem} className="text-xs text-[var(--accent-text)] hover:underline [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]">
                + Add line
              </button>
            </div>
            {lockedCount > 0 && (
              <p className="mb-2 text-sm text-[var(--text-muted)]">
                {lockedCount} line{lockedCount === 1 ? "" : "s"} from time logs are
                locked (Create & Lock).
              </p>
            )}
            <div className="space-y-2">
              <div className="grid grid-cols-[1fr_60px_80px_90px_auto] gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <span>Description</span>
                <span className="text-right">Qty</span>
                <span className="text-right">Rate</span>
                <span className="text-right">Amount</span>
                <span />
              </div>
              {manualItems.map((m) => {
                const locked = isLockedLine(m);
                return (
                  <div
                    key={m.id}
                    className="grid grid-cols-[1fr_60px_80px_90px_auto] gap-2 items-center"
                  >
                    <input
                      type="text"
                      placeholder="Description"
                      aria-label="Description"
                      value={m.description}
                      onChange={(e) => updateItem(m.id, "description", e.target.value)}
                      disabled={locked}
                      className="px-2 py-1.5 text-base pointer-fine:text-sm bg-[var(--bg-field)] border border-[var(--border-control)] rounded disabled:opacity-60"
                    />
                    <input
                      type="number"
                      step="0.01"
                      aria-label="Quantity"
                      value={m.quantity}
                      onChange={(e) => {
                        const qty = parseFloat(e.target.value);
                        updateItem(m.id, "quantity", Number.isFinite(qty) ? qty : 0);
                      }}
                      disabled={locked}
                      className="px-2 py-1.5 text-base pointer-fine:text-sm font-mono bg-[var(--bg-field)] border border-[var(--border-control)] rounded disabled:opacity-60"
                    />
                    <input
                      type="number"
                      step="0.01"
                      aria-label="Rate"
                      value={m.unit_rate}
                      onChange={(e) => {
                        const rate = parseFloat(e.target.value);
                        updateItem(m.id, "unit_rate", Number.isFinite(rate) ? rate : 0);
                      }}
                      disabled={locked}
                      className="px-2 py-1.5 text-base pointer-fine:text-sm font-mono bg-[var(--bg-field)] border border-[var(--border-control)] rounded disabled:opacity-60"
                    />
                    <span className="px-2 py-1.5 text-sm font-mono text-right text-[var(--text-secondary)]">
                      ${lineAmount(m.quantity, m.unit_rate).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(m.id)}
                      disabled={locked}
                      className="text-[var(--danger-text)] hover:underline text-sm disabled:opacity-40 disabled:cursor-not-allowed [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                      aria-label={locked ? "Locked from time log" : "Remove"}
                      title={locked ? "Locked from time log" : "Remove"}
                    >
                      {locked ? "·" : "✕"}
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Negative rates are allowed for discounts. Amount is always qty × rate.
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Footer
            </label>
            <textarea
              value={footer}
              onChange={(e) => setFooter(e.target.value)}
              rows={2}
              placeholder="e.g. Thank you for your business"
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-[var(--text-primary)] text-base pointer-fine:text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
              Terms & Conditions
            </label>
            <textarea
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              rows={4}
              placeholder="Payment is due within 30 days..."
              className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-[var(--text-primary)] text-base pointer-fine:text-sm"
            />
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-app)] px-4 py-3 space-y-1">
            {money.taxRate != null && (
              <>
                <p className="font-mono text-sm text-[var(--text-secondary)]">
                  Subtotal: ${money.subtotal.toFixed(2)}
                </p>
                <p className="font-mono text-sm text-[var(--text-secondary)]">
                  Tax ({money.taxRate}%): ${money.taxAmount.toFixed(2)}
                </p>
              </>
            )}
            <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">
              Total: ${money.total.toFixed(2)}
              {money.taxRate != null && (
                <span className="ml-2 text-xs font-sans font-normal text-[var(--text-muted)]">
                  incl. tax
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 border-t border-[var(--border)] p-5">
          {error && (
            <p className="text-sm text-[var(--danger-text)] text-right" role="alert">
              {error}
            </p>
          )}
          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[var(--border-control)] rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-card)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-foreground)] font-semibold rounded-lg disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
            >
              {submitting ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </form>
    </SlideOver>
  );
}
