"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { ProjectSlideOver } from "@/components/project-slide-over";
import { AddTaskSlideOver } from "@/components/add-task-slide-over";
import { ManualLogSlideOver } from "@/components/manual-log-slide-over";
import { CreateInvoiceSlideOver } from "@/components/create-invoice-slide-over";
import { deleteProject } from "@/app/actions/projects";
import {
  updateTask,
  deleteTask,
  getTaskTimeLogCount,
  reorderTasks,
} from "@/app/actions/clients-projects";
import type { ProjectListItem } from "@/types/database";
import { getServicesForSelect } from "@/app/actions/services";
import { EditLogSlideOver } from "@/components/edit-log-slide-over";
import { deleteTimeLog, type TimeLogRow } from "@/app/actions/time-logs";
import { formatDateOnly, formatInstantAsLocalDate } from "@/lib/dates";
import { useTimezone } from "@/contexts/timezone-context";
import {
  timeLogActionFlags,
  type ProjectLog,
} from "@/lib/time-logs/task-groups";

type TaskRow = {
  id: string | null;
  name: string;
  serviceId?: string | null;
  serviceName?: string | null;
  totalMinutes: number;
  isDone?: boolean;
  dueDate?: string | null;
  sortOrder?: number;
  logs?: ProjectLog[];
};
type ServiceOpt = { id: string; name: string };

type Client = {
  id: string;
  name: string;
  email: string | null;
  tax_id: string | null;
  currency: string;
};

export function ProjectDetailContent({
  client,
  project,
  tasks,
  totalMinutes = 0,
  taskFeatures = { extras: false },
}: {
  client: Client;
  project: ProjectListItem;
  tasks: TaskRow[];
  totalMinutes?: number;
  taskFeatures?: { extras: boolean };
}) {
  const router = useRouter();
  const timezone = useTimezone();
  const [slideOpen, setSlideOpen] = useState(false);
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [manualLogOpen, setManualLogOpen] = useState(false);
  const [createInvoiceOpen, setCreateInvoiceOpen] = useState(false);
  const [services, setServices] = useState<ServiceOpt[]>([]);
  const [editingLog, setEditingLog] = useState<TimeLogRow | null>(null);
  const [deletingLogId, setDeletingLogId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskName, setEditingTaskName] = useState("");
  const [editingTaskServiceId, setEditingTaskServiceId] = useState("");
  const [editingTaskDueDate, setEditingTaskDueDate] = useState("");
  const [savingTask, setSavingTask] = useState(false);
  const [reordering, setReordering] = useState(false);

  async function handleDeleteProject() {
    if (!confirm("Delete this project?")) return;
    const result = await deleteProject(project.id, client.id);
    if (result?.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Project deleted");
    router.push(`/clients/${client.id}`);
  }

  function openEdit() {
    setSlideOpen(true);
  }

  useEffect(() => {
    getServicesForSelect().then(setServices);
  }, []);

  function startEditTask(task: TaskRow) {
    if (!task.id) return;
    setEditingTaskId(task.id);
    setEditingTaskName(task.name);
    setEditingTaskServiceId(task.serviceId ?? "");
    setEditingTaskDueDate(task.dueDate ?? "");
  }

  function clearEditState() {
    setEditingTaskId(null);
    setEditingTaskName("");
    setEditingTaskServiceId("");
    setEditingTaskDueDate("");
  }

  async function handleUpdateTask() {
    if (!editingTaskId || savingTask) return;
    const updates: {
      name?: string;
      serviceId?: string;
      dueDate?: string | null;
    } = {};
    if (editingTaskName.trim()) updates.name = editingTaskName.trim();
    if (editingTaskServiceId) updates.serviceId = editingTaskServiceId;
    if (taskFeatures.extras) {
      updates.dueDate = editingTaskDueDate.trim() || null;
    }
    setSavingTask(true);
    const r = await updateTask(project.id, editingTaskId, updates);
    setSavingTask(false);
    if (r?.error) {
      toast.error(r.error);
      return;
    }
    toast.success("Task saved");
    clearEditState();
    router.refresh();
  }

  async function handleToggleDone(task: TaskRow) {
    if (!task.id || !taskFeatures.extras) return;
    const r = await updateTask(project.id, task.id, { isDone: !task.isDone });
    if (r?.error) {
      toast.error(r.error);
      return;
    }
    router.refresh();
  }

  async function handleMoveTask(taskId: string, direction: -1 | 1) {
    if (!taskFeatures.extras || reordering) return;
    const realIds = tasks.filter((t) => t.id).map((t) => t.id as string);
    const idx = realIds.indexOf(taskId);
    const swapWith = idx + direction;
    if (idx < 0 || swapWith < 0 || swapWith >= realIds.length) return;
    const next = [...realIds];
    [next[idx], next[swapWith]] = [next[swapWith], next[idx]];
    setReordering(true);
    const r = await reorderTasks(project.id, next);
    setReordering(false);
    if (r?.error) {
      toast.error(r.error);
      return;
    }
    router.refresh();
  }

  async function handleDeleteTask(taskId: string | null, taskName: string) {
    if (!taskId) return;
    const { count, totalMinutes: mins } = await getTaskTimeLogCount(taskId);
    const warning =
      count > 0
        ? `This task "${taskName}" has ${count} time log(s) (${mins} minutes recorded). The time will be kept but unassigned from this task. Delete anyway?`
        : `Delete task "${taskName}"?`;
    if (!confirm(warning)) return;
    const r = await deleteTask(taskId);
    if (r?.error) {
      toast.error(r.error);
      return;
    }
    toast.success("Task deleted");
    router.refresh();
  }

  function toTimeLogRow(log: ProjectLog): TimeLogRow {
    return {
      id: log.id,
      project_id: project.id,
      client_id: client.id,
      client_name: client.name,
      project_name: project.name,
      task_id: log.task_id,
      task_name: log.task_name,
      service_id: log.service_id,
      service_name:
        log.service_name ??
        (log.service_id
          ? services.find((s) => s.id === log.service_id)?.name ?? null
          : null),
      started_at: log.started_at,
      ended_at: log.ended_at,
      duration_minutes: log.duration_minutes,
      description: log.description,
      is_billable: log.is_billable,
      is_billed: log.is_billed,
    };
  }

  function openEditLog(log: ProjectLog) {
    setEditingLog(toTimeLogRow(log));
  }

  async function handleDeleteLog(log: ProjectLog) {
    const flags = timeLogActionFlags(log);
    if (!flags.canDelete) return;
    if (!confirm("Delete this time log?")) return;
    setDeletingLogId(log.id);
    const result = await deleteTimeLog(log.id);
    setDeletingLogId(null);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Time log deleted");
    router.refresh();
  }

  const realTaskIds = tasks.filter((t) => t.id).map((t) => t.id as string);

  return (
    <>
      <nav className="text-sm text-[var(--text-secondary)] mb-4 flex items-center gap-1.5">
        <Link href="/clients" className="hover:text-[var(--accent-text)] transition-colors">Clients</Link>
        <span>/</span>
        <Link href={`/clients/${client.id}`} className="hover:text-[var(--accent-text)] transition-colors">{client.name}</Link>
        <span>/</span>
        <span className="text-[var(--text-primary)] font-medium">{project.name}</span>
      </nav>
      <header className="mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <h1
            className="text-2xl font-bold text-[var(--text-primary)] truncate"
            title={project.name}
          >
            {project.name}
          </h1>
          <p className="text-[var(--text-secondary)] text-sm mt-1 truncate">
            {client.name}
            {client.email && ` · ${client.email}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => setManualLogOpen(true)}
            className="px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-foreground)] rounded-lg text-sm font-semibold [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
          >
            Manual Log
          </button>
          <button
            onClick={() => setCreateInvoiceOpen(true)}
            className="px-4 py-2 border border-[var(--border-control)] rounded-lg text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
          >
            Generate Invoice
          </button>
          <button
            onClick={openEdit}
            className="px-4 py-2 border border-[var(--border-control)] rounded-lg text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
          >
            Edit Project
          </button>
          <button
            onClick={handleDeleteProject}
            className="px-4 py-2 border border-[var(--danger-border)] rounded-lg text-sm font-semibold text-[var(--danger-text)] hover:bg-[var(--danger-bg)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
          >
            Delete Project
          </button>
        </div>
      </header>

      <div className="mb-6 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
          Billing
        </h3>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[var(--text-muted)] text-xs">Type</dt>
            <dd className="text-[var(--text-primary)] capitalize">
              {project.billing_type === "fixed" ? "Fixed price" : "Hourly"}
            </dd>
          </div>
          {project.billing_type === "hourly" && (
            <div>
              <dt className="text-[var(--text-muted)] text-xs">Hourly rate</dt>
              <dd className="text-[var(--text-primary)]">
                {project.hourly_rate != null && Number(project.hourly_rate) > 0
                  ? `$${Number(project.hourly_rate)}/hr`
                  : (
                    <>
                      From{" "}
                      <Link href="/services" className="text-[var(--accent-text)] hover:underline">
                        Services
                      </Link>
                    </>
                  )}
              </dd>
            </div>
          )}
          {project.billing_type === "fixed" && project.agreed_fee != null && (
            <div>
              <dt className="text-[var(--text-muted)] text-xs">Fixed fee</dt>
              <dd className="text-[var(--text-primary)] font-mono">
                ${Number(project.agreed_fee).toLocaleString("en-CA", {
                  minimumFractionDigits: 2,
                })}
              </dd>
            </div>
          )}
          {project.tax_rate != null && Number(project.tax_rate) > 0 && (
            <div>
              <dt className="text-[var(--text-muted)] text-xs">Tax</dt>
              <dd className="text-[var(--text-primary)]">{Number(project.tax_rate)}%</dd>
            </div>
          )}
          {(project.retainer_amount != null || project.retainer_hours != null) && (
            <div>
              <dt className="text-[var(--text-muted)] text-xs">Retainer</dt>
              <dd className="text-[var(--text-primary)]">
                {project.retainer_amount != null &&
                  `$${Number(project.retainer_amount).toLocaleString("en-CA")}/mo`}
                {project.retainer_amount != null &&
                  project.retainer_hours != null &&
                  " · "}
                {project.retainer_hours != null &&
                  `${Number(project.retainer_hours)}h/mo`}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-[var(--text-muted)] text-xs">Status</dt>
            <dd
              className={
                project.status === "active"
                  ? "text-[var(--success-text)] capitalize"
                  : "text-[var(--text-muted)] capitalize"
              }
            >
              {project.status}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mb-6 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">Hours spent</h3>
        <p className="text-sm text-[var(--text-primary)]">
          {project.estimated_hours != null && project.estimated_hours > 0
            ? `${((totalMinutes ?? 0) / 60).toFixed(1)} out of ${Number(project.estimated_hours).toFixed(1)} hours spent`
            : `${((totalMinutes ?? 0) / 60).toFixed(1)} hours spent`}
        </p>
        {project.estimated_hours != null && project.estimated_hours > 0 && (
          <div className="mt-2 h-2 w-full rounded-full bg-[var(--bg-app)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                ((totalMinutes ?? 0) / 60) / Number(project.estimated_hours) >= 1
                  ? "bg-[var(--red)]"
                  : ((totalMinutes ?? 0) / 60) / Number(project.estimated_hours) >= 0.8
                    ? "bg-[var(--amber)]"
                    : "bg-[var(--accent)]"
              }`}
              style={{
                width: `${Math.min(100, (((totalMinutes ?? 0) / 60) / Number(project.estimated_hours)) * 100)}%`,
              }}
            />
          </div>
        )}
      </div>

      {project.description && (
        <div className="mb-6 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">Description</h3>
          <div
            className="prose prose-invert prose-sm max-w-none text-[var(--text-primary)] prose-p:my-1 prose-ul:my-2 prose-ol:my-2"
            dangerouslySetInnerHTML={{ __html: project.description }}
          />
        </div>
      )}

      <ProjectSlideOver
        open={slideOpen}
        onClose={() => setSlideOpen(false)}
        onSuccess={() => router.refresh()}
        clientId={client.id}
        project={project}
        existingNames={[project.name]}
      />

      <AddTaskSlideOver
        open={addTaskOpen}
        onClose={() => setAddTaskOpen(false)}
        onSuccess={() => router.refresh()}
        projectId={project.id}
        clientId={client.id}
      />

      <ManualLogSlideOver
        open={manualLogOpen}
        onClose={() => setManualLogOpen(false)}
        initialClientId={client.id}
        initialProjectId={project.id}
      />

      <CreateInvoiceSlideOver
        open={createInvoiceOpen}
        onClose={() => setCreateInvoiceOpen(false)}
        initialClientId={client.id}
        initialProjectId={project.id}
      />

      {editingLog && (
        <EditLogSlideOver
          key={editingLog.id}
          log={editingLog}
          open={!!editingLog}
          onClose={() => setEditingLog(null)}
          onSuccess={() => router.refresh()}
        />
      )}

      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
        <div className="border-b border-[var(--border)] px-4 py-3 bg-[var(--bg-sidebar)]/50">
          <h3 className="text-sm font-semibold text-[var(--text-secondary)]">
            Tasks
          </h3>
        </div>
        <div className="p-4">
          {tasks.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] mb-3">
              No tasks yet. Add a task manually or log time — tasks will appear as you track.
            </p>
          ) : null}
          {!taskFeatures.extras && tasks.some((t) => t.id) ? (
            <p className="mb-3 text-xs text-[var(--text-muted)]">
              Done, due date, and reorder need a database update before they appear.
            </p>
          ) : null}
          {tasks.length > 0 && (
            <ul className="space-y-2 mb-3">
              {tasks.map((task, i) => {
                const realIdx = task.id ? realTaskIds.indexOf(task.id) : -1;
                const canMoveUp = taskFeatures.extras && realIdx > 0;
                const canMoveDown =
                  taskFeatures.extras &&
                  realIdx >= 0 &&
                  realIdx < realTaskIds.length - 1;
                return (
                <li
                  key={task.id ?? `derived-${task.name}-${i}`}
                  className="group/task py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                  {editingTaskId != null && editingTaskId === task.id ? (
                    <div className="flex gap-2 flex-1 flex-wrap items-center">
                      <input
                        type="text"
                        value={editingTaskName}
                        onChange={(e) => setEditingTaskName(e.target.value)}
                        onKeyDown={(e) =>
                          e.key === "Enter" && handleUpdateTask()
                        }
                        className="min-w-[120px] flex-1 rounded border border-[var(--border-control)] bg-[var(--bg-field)] px-2 py-1.5 text-base pointer-fine:text-sm"
                        placeholder="Task name"
                        aria-label="Task name"
                      />
                      <select
                        value={editingTaskServiceId}
                        onChange={(e) => setEditingTaskServiceId(e.target.value)}
                        className="rounded border border-[var(--border-control)] bg-[var(--bg-field)] px-2 py-1.5 text-base pointer-fine:text-sm"
                        aria-label="Service"
                      >
                        <option value="">Service</option>
                        {services.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                      {taskFeatures.extras && (
                        <input
                          type="date"
                          value={editingTaskDueDate}
                          onChange={(e) => setEditingTaskDueDate(e.target.value)}
                          className="rounded border border-[var(--border-control)] bg-[var(--bg-field)] px-2 py-1.5 text-base pointer-fine:text-sm"
                          aria-label="Due date"
                        />
                      )}
                      <button
                        type="button"
                        onClick={handleUpdateTask}
                        disabled={savingTask}
                        className="text-sm text-[var(--accent-text)] hover:underline disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                      >
                        {savingTask ? "Saving…" : "Save"}
                      </button>
                      <button
                        type="button"
                        onClick={clearEditState}
                        disabled={savingTask}
                        className="text-sm text-[var(--text-muted)] hover:underline [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        {task.id && taskFeatures.extras ? (
                          <input
                            type="checkbox"
                            checked={!!task.isDone}
                            onChange={() => handleToggleDone(task)}
                            className="h-4 w-4 shrink-0 rounded border-[var(--border-control)] [@media(pointer:coarse)]:h-6 [@media(pointer:coarse)]:w-6"
                            aria-label={
                              task.isDone
                                ? `Mark "${task.name}" not done`
                                : `Mark "${task.name}" done`
                            }
                          />
                        ) : null}
                        <span
                          className={`text-sm font-medium ${
                            task.isDone
                              ? "text-[var(--text-muted)] line-through"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {task.name}
                          {task.serviceName && (
                            <span className="ml-2 inline-flex rounded-full bg-[var(--success-bg)] px-2 py-0.5 text-xs font-medium text-[var(--success-text)] no-underline">
                              {task.serviceName}
                            </span>
                          )}
                          {taskFeatures.extras && task.dueDate && (
                            <span className="ml-2 text-xs text-[var(--text-secondary)] no-underline">
                              Due {formatDateOnly(task.dueDate)}
                            </span>
                          )}
                          <span className="ml-2 font-mono text-xs text-[var(--text-secondary)] no-underline">
                            Total: {(task.totalMinutes / 60).toFixed(1)}h
                          </span>
                        </span>
                      </div>
                      {task.id ? (
                        <div className="flex shrink-0 items-center gap-2 opacity-0 group-hover/task:opacity-100 transition-opacity [@media(hover:none)]:!opacity-100">
                          {taskFeatures.extras && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleMoveTask(task.id!, -1)}
                                disabled={!canMoveUp || reordering}
                                className="text-xs text-[var(--text-muted)] hover:underline disabled:opacity-30 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                                aria-label="Move up"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveTask(task.id!, 1)}
                                disabled={!canMoveDown || reordering}
                                className="text-xs text-[var(--text-muted)] hover:underline disabled:opacity-30 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                                aria-label="Move down"
                              >
                                ↓
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => startEditTask(task)}
                            className="text-xs text-[var(--accent-text)] hover:underline [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteTask(task.id, task.name)
                            }
                            className="text-xs text-[var(--danger-text)] hover:underline [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                          >
                            Delete
                          </button>
                        </div>
                      ) : null}
                    </>
                  )}
                  </div>
                  {(task.logs ?? []).length > 0 ? (
                    <ul className="mt-1 ml-1 space-y-1 border-l border-[var(--border)] pl-3">
                      {(task.logs ?? []).map((log) => {
                        const flags = timeLogActionFlags(log);
                        return (
                          <li
                            key={log.id}
                            className="flex items-center justify-between gap-2 py-1"
                          >
                            <span className="min-w-0 truncate text-xs text-[var(--text-secondary)]">
                              {log.started_at
                                ? formatDateOnly(
                                    formatInstantAsLocalDate(
                                      log.started_at,
                                      timezone
                                    )
                                  )
                                : "—"}
                              {" · "}
                              {(log.duration_minutes / 60).toFixed(1)}h
                              {log.description?.trim()
                                ? ` · ${log.description.trim()}`
                                : ""}
                              {log.is_billed ? " · billed" : ""}
                            </span>
                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditLog(log)}
                                className="text-xs text-[var(--accent-text)] hover:underline [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteLog(log)}
                                disabled={
                                  !flags.canDelete || deletingLogId === log.id
                                }
                                className="text-xs text-[var(--danger-text)] hover:underline disabled:cursor-not-allowed disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                                title={
                                  log.is_billed
                                    ? "Cannot delete billed log"
                                    : "Delete"
                                }
                              >
                                Delete
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
              })}
            </ul>
          )}
          <button
            type="button"
            onClick={() => setAddTaskOpen(true)}
            className="text-sm text-[var(--accent-text)] hover:underline [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
          >
            + Add task
          </button>
        </div>
      </div>
    </>
  );
}
