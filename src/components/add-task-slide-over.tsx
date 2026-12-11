"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { SlideOver } from "./slide-over";
import { createTask } from "@/app/actions/clients-projects";
import { addTimeLogForTask } from "@/app/actions/time-logs";
import { getServicesForSelect } from "@/app/actions/services";
import { useTimezone } from "@/contexts/timezone-context";
import { localToday } from "@/lib/dates";

type ServiceOpt = { id: string; name: string };

type AddTaskSlideOverProps = {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  projectId: string;
  clientId?: string; // optional, for future use
};

export function AddTaskSlideOver({
  open,
  onClose,
  onSuccess,
  projectId,
}: AddTaskSlideOverProps) {
  const timezone = useTimezone();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [taskName, setTaskName] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [services, setServices] = useState<ServiceOpt[]>([]);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [description, setDescription] = useState("");
  const [isBillable, setIsBillable] = useState(true);

  useEffect(() => {
    if (open) getServicesForSelect().then(setServices);
  }, [open]);

  useEffect(() => {
    if (open) {
      setDate(localToday(timezone));
      setStartTime("09:00");
      setEndTime("17:00");
      setDescription("");
      setIsBillable(true);
    }
  }, [open, timezone]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!taskName.trim() || !serviceId) {
      setError("Task name and service are required.");
      return;
    }
    setError(null);
    setSaving(true);

    const taskResult = await createTask(projectId, serviceId, taskName.trim());
    if (taskResult?.error) {
      setError(taskResult.error);
      setSaving(false);
      return;
    }

    const addTimeEntry = startTime && endTime;
    if (addTimeEntry && taskResult?.task?.id) {
      const d = date || localToday(timezone);
      // Duration for validation only; server builds instants in user timezone
      const [sh, sm] = startTime.split(":").map(Number);
      const [eh, em] = endTime.split(":").map(Number);
      const durationMinutes = eh * 60 + em - (sh * 60 + sm);
      if (durationMinutes <= 0) {
        setError("End time must be after start time.");
        setSaving(false);
        return;
      }
      const logResult = await addTimeLogForTask(projectId, taskResult.task.id, {
        date: d,
        durationMinutes,
        startTime,
        endTime,
        description: description.trim() || null,
        isBillable: isBillable,
      });
      if (logResult?.error) {
        setError(logResult.error);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    setTaskName("");
    setServiceId("");
    toast.success("Task added");
    onSuccess?.();
    onClose();
  }

  return (
    <SlideOver open={open} onClose={onClose} title="Add Task">
      <form onSubmit={handleSubmit} className="flex h-full min-h-0 flex-col">
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">
              Task name *
            </label>
            <input
              type="text"
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
              placeholder="e.g. Logo concepts"
              className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">
              Service *
            </label>
            <select
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              required
            >
              <option value="">Select service</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="border-t border-[var(--border)] pt-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Optional: Add time entry now
            </p>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">
                  Time
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    aria-label="Start time"
                    className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 font-mono text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  />
                  <span className="text-[var(--text-muted)]">–</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    aria-label="End time"
                    className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 font-mono text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Logo concepts"
                  className="w-full rounded-lg border border-[var(--border-control)] bg-[var(--bg-field)] px-3 py-2 text-base pointer-fine:text-sm text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">
                  Billable / Non-billable
                </label>
                <div className="flex gap-4">
                  <label className="flex cursor-pointer items-center gap-2 [@media(pointer:coarse)]:min-h-[44px]">
                    <input
                      type="radio"
                      name="is_billable"
                      checked={isBillable}
                      onChange={() => setIsBillable(true)}
                      className="accent-[var(--accent)]"
                    />
                    <span className="text-sm">Billable</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 [@media(pointer:coarse)]:min-h-[44px]">
                    <input
                      type="radio"
                      name="is_billable"
                      checked={!isBillable}
                      onChange={() => setIsBillable(false)}
                      className="accent-[var(--accent)]"
                    />
                    <span className="text-sm">Non-billable</span>
                  </label>
                </div>
              </div>
            </div>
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
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] disabled:opacity-50 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
          >
            {saving ? "Saving..." : "Add Task"}
          </button>
        </div>
      </form>
    </SlideOver>
  );
}
