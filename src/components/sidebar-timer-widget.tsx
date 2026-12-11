"use client";

import { toast } from "sonner";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { startTimer, stopTimer } from "@/app/actions/time-logs";
import {
  getClientsForTimer,
  getProjectsForTimer,
  getServicesForTimer,
  getTasksForTimer,
  createTask,
  getActiveTimer,
  type ClientOption,
  type ProjectOption,
  type ServiceOption,
  type TaskOpt,
  type ActiveTimer,
} from "@/app/actions/timer";
import {
  getOrgClientsForTimer,
  getOrgProjectsForTimer,
  getOrgServicesForTimer,
  getOrgTasksForTimer,
  createOrgTask,
} from "@/app/actions/org-tracking";
import { filterTasksForService } from "@/lib/timer/filter-tasks";

type TimerScope = "contractor" | "org";

function selectionKey(scope: TimerScope) {
  return scope === "org" ? "timvo-org-timer-selection" : "timvo-timer-selection";
}

type SavedSelection = {
  clientId: string;
  projectId: string;
  serviceId: string;
  taskId: string;
};

function readSavedSelection(scope: TimerScope): SavedSelection | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(selectionKey(scope));
    return raw ? (JSON.parse(raw) as SavedSelection) : null;
  } catch {
    return null;
  }
}

function writeSavedSelection(scope: TimerScope, value: SavedSelection) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(selectionKey(scope), JSON.stringify(value));
}

function formatTime(secs: number) {
  const h = Math.floor(secs / 3600).toString().padStart(2, "0");
  const m = Math.floor((secs % 3600) / 60).toString().padStart(2, "0");
  const s = (secs % 60).toString().padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function SidebarTimerWidget({ scope = "contractor" }: { scope?: TimerScope }) {
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [projectTasks, setProjectTasks] = useState<TaskOpt[]>([]);
  const [clientId, setClientId] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [taskId, setTaskId] = useState("");
  const [addingTask, setAddingTask] = useState(false);
  const [newTaskName, setNewTaskName] = useState("");
  const [activeTimer, setActiveTimer] = useState<ActiveTimer>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const restoredRef = useRef(false);

  const tasks = useMemo(
    () => filterTasksForService(projectTasks, serviceId || null),
    [projectTasks, serviceId]
  );

  useEffect(() => {
    setTaskId((prev) => (tasks.some((t) => t.id === prev) ? prev : ""));
  }, [tasks]);

  const load = useCallback(async () => {
    const loadClients = scope === "org" ? getOrgClientsForTimer : getClientsForTimer;
    const loadServices = scope === "org" ? getOrgServicesForTimer : getServicesForTimer;
    const [clientsList, servicesList, active] = await Promise.all([
      loadClients(),
      loadServices(),
      getActiveTimer(),
    ]);
    setClients(clientsList);
    setServices(servicesList);
    setActiveTimer(active);
    setLoading(false);

    if (!restoredRef.current) {
      restoredRef.current = true;
      const saved = readSavedSelection(scope);
      if (saved?.clientId && clientsList.some((c) => c.id === saved.clientId)) {
        setClientId(saved.clientId);
        setSelectedProjectId(saved.projectId);
        setServiceId(saved.serviceId);
        setTaskId(saved.taskId);
      }
    }
  }, [scope]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    writeSavedSelection(scope, {
      clientId,
      projectId: selectedProjectId,
      serviceId,
      taskId,
    });
  }, [scope, clientId, selectedProjectId, serviceId, taskId]);

  useEffect(() => {
    if (!clientId) {
      setProjects([]);
      setSelectedProjectId("");
      setProjectTasks([]);
      setTaskId("");
      return;
    }
    let cancelled = false;
    const clientName = clients.find((c) => c.id === clientId)?.name ?? "";
    (scope === "org" ? getOrgProjectsForTimer : getProjectsForTimer)(
      clientId,
      clientName
    ).then((projs) => {
      if (cancelled) return;
      setProjects(projs);
      setSelectedProjectId((prev) => {
        if (prev && projs.some((p) => p.id === prev)) return prev;
        const saved = readSavedSelection(scope);
        if (saved?.projectId && projs.some((p) => p.id === saved.projectId)) {
          return saved.projectId;
        }
        return projs[0]?.id ?? "";
      });
    });
    return () => {
      cancelled = true;
    };
  }, [clientId, clients, scope]);

  useEffect(() => {
    if (!selectedProjectId) {
      setProjectTasks([]);
      setTaskId("");
      return;
    }
    let cancelled = false;
    // Load all project tasks once; filter by service client-side.
    (scope === "org" ? getOrgTasksForTimer : getTasksForTimer)(selectedProjectId).then(
      (list) => {
        if (cancelled) return;
        setProjectTasks(list);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [selectedProjectId, scope]);

  async function handleAddTask() {
    if (!newTaskName.trim() || !selectedProjectId || !serviceId) return;
    const r = await (scope === "org" ? createOrgTask : createTask)(selectedProjectId, serviceId, newTaskName.trim());
    if (r?.error) {
      toast.error(r.error);
      return;
    }
    if (r?.task) {
      setProjectTasks((prev) =>
        [...prev, r.task].sort((a, b) => a.name.localeCompare(b.name))
      );
      setTaskId(r.task.id);
      setNewTaskName("");
      setAddingTask(false);
    }
  }

  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!activeTimer) {
      setElapsed(0);
      return;
    }
    const update = () =>
      setElapsed(
        Math.floor((Date.now() - new Date(activeTimer!.startedAt).getTime()) / 1000)
      );
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [activeTimer]);

  async function handleStop() {
    if (actionLoading || !activeTimer) return;
    setActionLoading(true);
    const r = await stopTimer();
    if (r?.error) toast.error(r.error);
    else setActiveTimer(null);
    setActionLoading(false);
  }

  async function handleStart() {
    if (actionLoading) return;
    const pid = selectedProjectId || projects[0]?.id;
    if (!pid) {
      toast.error("Add a project first (Clients & Projects → select client → Add Project)");
      return;
    }
    if (!serviceId && services.length > 0) {
      toast.error("Select a service type (e.g. Design, Development) to record time at the correct rate.");
      return;
    }
    setActionLoading(true);
    const r = await startTimer(pid, { taskId: taskId || undefined });
    if (r?.error) toast.error(r.error);
    else if (r?.startedAt) {
      const proj = projects.find((p) => p.id === pid);
      const client = clients.find((c) => c.id === clientId);
      const task = tasks.find((t) => t.id === taskId);
      setActiveTimer({
        id: r.logId!,
        projectId: pid,
        projectName: proj?.name ?? "",
        clientName: client?.name ?? "",
        taskName: task?.name,
        startedAt: r.startedAt,
      });
    }
    setActionLoading(false);
  }

  if (loading) {
    return (
      <div className="mx-3 my-4 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-3">
        <div className="text-xs text-[var(--text-muted)]">Loading…</div>
      </div>
    );
  }

  if (activeTimer) {
    return (
      <div className="relative mx-3 my-4 overflow-hidden rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] p-3">
        <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent-border)] to-transparent" />
        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[var(--accent-text)]">
          <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--success)]" />
          Active Session
        </div>
        <div className="mb-2 truncate text-xs text-[var(--text-secondary)]" title={
          [
            activeTimer.projectName,
            activeTimer.clientName,
            activeTimer.taskName,
          ]
            .filter(Boolean)
            .join(" · ")
        }>
          {activeTimer.projectName}
          {activeTimer.clientName ? ` · ${activeTimer.clientName}` : ""}
          {activeTimer.taskName ? ` · ${activeTimer.taskName}` : ""}
        </div>
        <div className="mb-2.5 font-mono text-[22px] font-semibold tracking-tight text-[var(--text-primary)]">
          {formatTime(elapsed)}
        </div>
        <button
          type="button"
          onClick={handleStop}
          disabled={actionLoading}
          className="w-full rounded-md border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2 py-1.5 text-xs font-semibold text-[var(--danger-text)] transition-colors hover:underline disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
        >
          ■ Stop Timer
        </button>
      </div>
    );
  }

  return (
    <div className="mx-3 my-4 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-3">
      <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)]">
        Timer
      </div>
      <select
        value={clientId}
        onChange={(e) => {
          setClientId(e.target.value);
          setSelectedProjectId("");
          setServiceId("");
          setTaskId("");
          setProjectTasks([]);
        }}
        className="mb-1.5 w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-2 py-1.5 text-base pointer-fine:text-sm text-[var(--text-primary)]"
      >
        <option value="">{clients.length === 0 ? "No clients" : "Select client"}</option>
        {clients.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <select
        value={selectedProjectId}
        onChange={(e) => {
          setSelectedProjectId(e.target.value);
          setTaskId("");
        }}
        disabled={!clientId}
        className="mb-1.5 w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-2 py-1.5 text-base pointer-fine:text-sm text-[var(--text-primary)] disabled:opacity-50"
      >
        <option value="">{projects.length === 0 ? "No projects" : "Select project"}</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.displayName || p.name}
          </option>
        ))}
      </select>
      <select
        value={serviceId}
        onChange={(e) => setServiceId(e.target.value)}
        disabled={!selectedProjectId}
        className="mb-1.5 w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-2 py-1.5 text-base pointer-fine:text-sm text-[var(--text-primary)] disabled:opacity-50"
      >
        <option value="">
          {services.length === 0 ? "Add services first (Settings)" : "Service type *"}
        </option>
        {services.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
            {s.default_rate != null
              ? s.billing_type === "fixed"
                ? ` · $${s.default_rate} flat`
                : ` · $${s.default_rate}/hr`
              : ""}
          </option>
        ))}
      </select>
      <div className="mb-2 space-y-1">
        <select
          value={taskId}
          onChange={(e) => setTaskId(e.target.value)}
          disabled={!selectedProjectId}
          className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-2 py-1.5 text-base pointer-fine:text-sm text-[var(--text-primary)] disabled:opacity-50"
        >
          <option value="">Task (optional)</option>
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        {selectedProjectId && serviceId && (
          addingTask ? (
            <div className="flex gap-1">
              <input
                type="text"
                value={newTaskName}
                onChange={(e) => setNewTaskName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTask())}
                placeholder="Task name"
                aria-label="New task name"
                className="flex-1 rounded border border-[var(--border-control)] bg-[var(--bg-field)] px-1.5 py-1 text-base pointer-fine:text-sm text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={handleAddTask}
                className="rounded bg-[var(--accent)] px-2 py-1 text-xs text-[var(--accent-foreground)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => { setAddingTask(false); setNewTaskName(""); }}
                className="text-xs text-[var(--text-muted)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAddingTask(true)}
              className="text-xs text-[var(--accent-text)] hover:underline [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
            >
              + New task
            </button>
          )
        )}
      </div>
      <button
        type="button"
        onClick={handleStart}
        disabled={actionLoading || !clientId || projects.length === 0 || !serviceId}
        className="w-full rounded-lg bg-[var(--accent)] px-2 py-1.5 text-xs font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
      >
        ▶ Start Timer
      </button>
    </div>
  );
}
