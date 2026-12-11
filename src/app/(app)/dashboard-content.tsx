"use client";

import { useState } from "react";
import Link from "next/link";
import { CreateInvoiceSlideOver } from "@/components/create-invoice-slide-over";
import { ManualLogSlideOver } from "@/components/manual-log-slide-over";
import { useTranslations } from "@/contexts/locale-context";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const PROJECT_COLORS: Record<string, string> = {
  default: "#6b7280",
};

type DashboardContentProps = {
  unbilledTotal: number;
  unbilledLogCount?: number;
  unbilledMissingRateCount?: number;
  weekMinutes: number;
  receivedTotal: number;
  /** Absolute hours per day Mon–Sun (same source as weekMinutes / Logs). */
  weekDayHours?: number[];
  effectiveRate?: number | null;
  targetRate?: number | null;
  mostProfitableClient?: { name: string; effectiveRate: number } | null;
  incomeSummary?: { currentMonth: number; lastMonth: number; ytd: number };
  projectedAnnual?: number;
  annualGoal?: number | null;
  recentLogs?: Array<{
    id: string;
    description: string | null;
    title?: string;
    duration_minutes: number;
    amount: number;
    missingRate?: boolean;
    projectName: string;
    projectColor?: string;
    isBilled: boolean;
  }>;
  recentInvoices?: Array<{
    id: string;
    clientName: string;
    total_amount: number;
    status: string;
    date: string;
  }>;
};

function MetricCard({
  label,
  value,
  sub,
  subClass = "",
  icon,
  iconBg,
  highlight,
}: {
  label: string;
  value: string;
  sub: string;
  subClass?: string;
  icon: string;
  iconBg: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-[14px] border bg-[var(--bg-card)] p-5 backdrop-blur-sm transition-all hover:-translate-y-px hover:border-[var(--border-strong)] hover:shadow-xl hover:shadow-black/30 ${
        highlight
          ? "border-[var(--accent-border)] bg-[var(--accent-bg)] hover:border-[var(--accent-border)]"
          : "border-[var(--border)]"
      }`}
    >
      <div className="mb-3.5 flex items-start justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          {label}
        </span>
        <div
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[13px]"
          style={{ background: iconBg }}
        >
          {icon}
        </div>
      </div>
      <div className="font-mono text-[26px] font-semibold leading-none tracking-tight text-[var(--text-primary)]">
        {value}
      </div>
      <div className={`mt-1.5 text-xs font-medium text-[var(--text-muted)] ${subClass}`}>
        {sub}
      </div>
    </div>
  );
}

export function DashboardContent({
  unbilledTotal,
  unbilledLogCount = 0,
  unbilledMissingRateCount = 0,
  weekMinutes,
  receivedTotal,
  weekDayHours = [0, 0, 0, 0, 0, 0, 0],
  effectiveRate = null,
  targetRate = null,
  mostProfitableClient = null,
  incomeSummary,
  projectedAnnual = 0,
  annualGoal = null,
  recentLogs = [],
  recentInvoices = [],
}: DashboardContentProps) {
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [manualLogOpen, setManualLogOpen] = useState(false);
  const t = useTranslations();

  const weekHours = (weekMinutes / 60).toFixed(1);
  const maxDayHours = Math.max(...weekDayHours, 0.01);
  const gapToGoal =
    annualGoal != null && projectedAnnual > 0 ? annualGoal - projectedAnnual : null;
  const unbilledSub =
    unbilledMissingRateCount > 0
      ? `${unbilledLogCount} ${t("dashboard.logsReady")} · ${unbilledMissingRateCount} missing rate`
      : `${unbilledLogCount} ${t("dashboard.logsReady")}`;

  return (
    <>
      {/* MVP Hero: Effective rate, most profitable client, projection */}
      <div className="mb-7 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-bg)] p-5">
          <div className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
            {t("dashboard.effectiveRate")}
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[var(--accent-text)]">
            {effectiveRate != null ? (
              <>${effectiveRate.toFixed(0)}/hr</>
            ) : (
              <span className="text-[var(--text-muted)]">—</span>
            )}
          </div>
          {targetRate != null && (
            <div className="mt-1 text-xs text-[var(--text-muted)]">
              Target: ${targetRate.toFixed(0)}/hr
              {effectiveRate != null && effectiveRate >= targetRate ? (
                <span className="ml-1.5 text-[var(--success-text)]">✓</span>
              ) : null}
            </div>
          )}
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5">
          <div className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
            {t("dashboard.mostProfitableClient")}
          </div>
          <div className="mt-2 font-semibold text-[var(--text-primary)]">
            {mostProfitableClient ? (
              <>
                {mostProfitableClient.name}
                <span className="ml-2 font-mono text-[13px] font-bold text-[var(--success-text)]">
                  ${mostProfitableClient.effectiveRate.toFixed(0)}/hr
                </span>
              </>
            ) : (
              <span className="text-[var(--text-muted)]">—</span>
            )}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5">
          <div className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
            {t("dashboard.projectedAnnual")}
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[var(--text-primary)]">
            ${projectedAnnual.toLocaleString("en-US", { minimumFractionDigits: 0 })}
          </div>
          {incomeSummary != null && (
            <div className="mt-1 text-xs text-[var(--text-muted)]">
              {t("dashboard.ytd")}: ${incomeSummary.ytd.toLocaleString("en-US", { minimumFractionDigits: 0 })}
            </div>
          )}
          {annualGoal != null && (
            <div className="mt-1 text-xs text-[var(--text-muted)]">
              Goal: ${annualGoal.toLocaleString()}
              {gapToGoal != null && (
                <span className={gapToGoal >= 0 ? "text-[var(--warning-text)]" : "text-[var(--success-text)]"}>
                  {" "}
                  ({gapToGoal >= 0 ? "—" : "+"}${Math.abs(gapToGoal).toLocaleString()})
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Income: Current month, last month, YTD */}
      {incomeSummary && (
        <div className="mb-7 flex flex-wrap gap-3 text-sm">
          <span className="rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2 font-mono">
            {t("dashboard.thisMonthRevenue")}: ${incomeSummary.currentMonth.toLocaleString("en-US", { minimumFractionDigits: 0 })}
          </span>
          <span className="rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2 font-mono">
            {t("dashboard.lastMonthRevenue")}: ${incomeSummary.lastMonth.toLocaleString("en-US", { minimumFractionDigits: 0 })}
          </span>
          <span className="rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2 font-mono">
            {t("dashboard.ytd")}: ${incomeSummary.ytd.toLocaleString("en-US", { minimumFractionDigits: 0 })}
          </span>
        </div>
      )}

      <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <MetricCard
          label={t("dashboard.thisMonth")}
          value={`$${receivedTotal.toLocaleString("en-US", { minimumFractionDigits: 0 })}`}
          sub={t("dashboard.paidInvoices")}
          icon="💰"
          iconBg="var(--success-bg)"
        />
        <MetricCard
          label={t("dashboard.unbilled")}
          value={`$${unbilledTotal.toLocaleString("en-US", { minimumFractionDigits: 0 })}`}
          sub={unbilledSub}
          subClass={unbilledMissingRateCount > 0 ? "text-[var(--warning-text)]" : ""}
          icon="⏳"
          iconBg="var(--warning-bg)"
          highlight
        />
        <MetricCard
          label={`${t("dashboard.weekTotal")} (h)`}
          value={`${weekHours}h`}
          sub={t("dashboard.totalTracked")}
          icon="⏱"
          iconBg="var(--accent-bg)"
        />
        <MetricCard
          label={t("dashboard.recentInvoices")}
          value={String(recentInvoices.length)}
          sub={t("dashboard.last7Days")}
          icon="📄"
          iconBg="var(--accent-bg)"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_360px]">
        {/* Left: Heatmap + Unbilled + Recent Logs */}
        <div className="flex flex-col gap-5">
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div>
                <div className="text-[13px] font-bold text-[var(--text-primary)]">
                  {t("dashboard.weeklyActivity")}
                </div>
                <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {t("dashboard.weekTotal")}
                </div>
              </div>
              <button
                onClick={() => setManualLogOpen(true)}
                className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-text)] transition-colors hover:underline [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
              >
                + {t("dashboard.manualLog")}
              </button>
            </div>
            <div className="p-5">
              <div className="mb-2 flex h-[120px] items-end gap-3">
                {weekDayHours.map((hours, i) => (
                  <div
                    key={i}
                    className="flex flex-1 flex-col items-center gap-1.5"
                  >
                    <span className="font-mono text-xs font-medium text-[var(--text-muted)]">
                      {(hours || 0).toFixed(1)}h
                    </span>
                    <div
                      className="relative w-full rounded-t-md bg-gradient-to-t from-[var(--accent-border)] to-[var(--accent-bg)]"
                      style={{
                        height: `${Math.max(((hours || 0) / maxDayHours) * 100, hours > 0 ? 8 : 2)}px`,
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="mb-2.5 h-px bg-[var(--row-hover)]" />
              <div className="flex justify-between">
                {DAYS.map((d) => (
                  <span
                    key={d}
                    className="flex-1 text-center text-xs font-semibold text-[var(--text-muted)]"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>

            {/* Unbilled / Received Banner */}
            <div className="mx-5 mb-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] px-4 py-3.5">
              <div className="flex items-center gap-6">
                <div>
                  <div className="font-mono text-[22px] font-semibold tracking-tight text-[var(--accent-text)]">
                    ${unbilledTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[var(--text-muted)]">
                    {t("dashboard.unbilled")}
                    {unbilledLogCount > 0 && (
                      <span className="ml-1">· {unbilledLogCount} logs</span>
                    )}
                  </div>
                  {unbilledMissingRateCount > 0 && (
                    <div className="mt-1 text-sm font-medium text-[var(--warning-text)]">
                      {unbilledMissingRateCount} log
                      {unbilledMissingRateCount === 1 ? "" : "s"} have no project or
                      service rate — set a rate before invoicing.
                    </div>
                  )}
                </div>
                <div className="h-10 w-px bg-[var(--row-hover)]" />
                <div>
                  <div className="font-mono text-[18px] font-semibold tracking-tight text-[var(--success-text)]">
                    ${receivedTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[var(--text-muted)]">
                    {t("dashboard.received")}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setInvoiceOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-[12px] font-bold text-[var(--accent-foreground)] transition-all hover:-translate-y-px [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
              >
                ⚡ {t("dashboard.generateInvoice")}
              </button>
            </div>
          </div>

          {/* Recent Logs */}
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div className="text-[13px] font-bold text-[var(--text-primary)]">
                {t("dashboard.recentLogs")}
              </div>
              <Link
                href="/clients"
                className="text-xs font-semibold text-[var(--accent-text)]"
              >
                {t("dashboard.viewAll")}
              </Link>
            </div>
            <div className="divide-y divide-[var(--divider)] px-5">
              {recentLogs.length === 0 ? (
                <div className="py-8 text-center text-[12px] text-[var(--text-muted)]">
                  {t("dashboard.noLogs")}
                </div>
              ) : (
                recentLogs.slice(0, 6).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center gap-3 border-b border-[var(--divider)] py-2.5 last:border-0"
                  >
                    <div
                      className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                      style={{
                        background:
                          log.projectColor ||
                          PROJECT_COLORS[log.projectName] ||
                          PROJECT_COLORS.default,
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] font-medium text-[var(--text-primary)]">
                        {log.title || log.description || log.projectName || "Time"}
                      </div>
                      <div className="text-xs font-semibold text-[var(--text-muted)]">
                        {log.projectName}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-medium text-[var(--text-secondary)]">
                      {(log.duration_minutes / 60).toFixed(1)}h
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-xs font-bold ${
                        log.isBilled
                          ? "bg-[var(--status-draft-bg)] text-[var(--status-draft-text)]"
                          : "bg-[var(--success-bg)] text-[var(--success-text)]"
                      }`}
                    >
                      {log.isBilled ? "BILLED" : "UNBILLED"}
                    </span>
                    <span className="font-mono text-[12px] font-semibold text-[var(--text-primary)]">
                      ${log.amount.toFixed(2)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Recent Invoices + Quick Stats */}
        <div className="flex flex-col gap-0">
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div className="text-[13px] font-bold text-[var(--text-primary)]">
                {t("dashboard.recentInvoices")}
              </div>
              <Link
                href="/invoices"
                className="text-xs font-semibold text-[var(--accent-text)]"
              >
                + {t("common.add")}
              </Link>
            </div>
            <div className="divide-y divide-[var(--divider)]">
              {recentInvoices.length === 0 ? (
                <div className="px-5 py-8 text-center text-[12px] text-[var(--text-muted)]">
                  {t("dashboard.noInvoices")}
                </div>
              ) : (
                recentInvoices.map((inv) => (
                  <Link
                    key={inv.id}
                    href={`/invoices/${inv.id}`}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-[var(--row-hover)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                  >
                    <div>
                      <div className="font-mono text-xs font-semibold text-[var(--accent-text)]">
                        #{inv.id.slice(0, 8)}
                      </div>
                      <div className="text-[12px] font-medium text-[var(--text-primary)]">
                        {inv.clientName}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {inv.date}
                      </div>
                    </div>
                    <div className="ml-auto text-right">
                      <div className="font-mono text-[13px] font-semibold text-[var(--text-primary)]">
                        ${Number(inv.total_amount).toFixed(2)}
                      </div>
                      <div className="mt-1">
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-xs font-bold uppercase ${
                            inv.status === "paid"
                              ? "bg-[var(--status-paid-bg)] text-[var(--status-paid-text)]"
                              : inv.status === "sent"
                                ? "bg-[var(--status-sent-bg)] text-[var(--status-sent-text)]"
                                : inv.status === "draft"
                                  ? "bg-[var(--status-draft-bg)] text-[var(--status-draft-text)]"
                                  : "bg-[var(--status-overdue-bg)] text-[var(--status-overdue-text)]"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <CreateInvoiceSlideOver
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
      />
      <ManualLogSlideOver
        open={manualLogOpen}
        onClose={() => setManualLogOpen(false)}
      />
    </>
  );
}
