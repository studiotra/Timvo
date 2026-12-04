"use client";

import { useState, type FormEvent } from "react";
import { submitDesktopBetaFeedback } from "@/app/actions/desktop-feedback";

export function DesktopBetaFeedback() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await submitDesktopBetaFeedback(new FormData(event.currentTarget));
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setSent(true);
  }

  return (
    <section id="feedback" className="mt-8 scroll-mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <h2 className="text-lg font-semibold text-white">Send beta feedback</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-white/50">
        What worked, what broke, and what you wish the timer did. We read every note.
      </p>
      {sent ? (
        <p className="mt-4 text-sm text-emerald-300">Thanks. Your feedback is in.</p>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          <input
            name="company"
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden
          />
          <label className="block text-sm text-white/70">
            What should we know?
            <textarea
              name="message"
              required
              minLength={4}
              maxLength={2000}
              rows={4}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0a0e17] px-3.5 py-3 text-white outline-none ring-indigo-400/40 focus:ring-2"
              placeholder="The timer didn’t stay in the menu bar after sleep…"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm text-white/70">
              Email <span className="text-white/35">(optional)</span>
              <input
                name="email"
                type="email"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0a0e17] px-3.5 py-3 text-white outline-none ring-indigo-400/40 focus:ring-2"
                placeholder="you@studio.com"
              />
            </label>
            <label className="block text-sm text-white/70">
              You’re on
              <select
                name="platform"
                defaultValue="macos"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0a0e17] px-3.5 py-3 text-white outline-none ring-indigo-400/40 focus:ring-2"
              >
                <option value="macos">macOS</option>
                <option value="windows">Windows</option>
                <option value="web">Haven’t installed yet</option>
              </select>
            </label>
          </div>
          {error && <p className="text-sm text-rose-300">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-white/10 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send feedback"}
          </button>
        </form>
      )}
    </section>
  );
}
