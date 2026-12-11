"use client";

import { useState } from "react";
import Link from "next/link";
import { loadBrowserClient } from "@/lib/supabase/load-client";
import { useRouter } from "next/navigation";
import { TimvoLogo } from "@/components/timvo-logo";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const supabase = await loadBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage({ type: "success", text: "Password updated. Redirecting..." });
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 1500);
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Something went wrong",
      });
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)] px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/welcome" className="inline-flex justify-center hover:opacity-90 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:items-center">
            <TimvoLogo variant="logo" surface="auto" height={40} priority />
          </Link>
          <h1 className="mt-4 text-2xl font-bold text-[var(--text-primary)]">Reset password</h1>
          <p className="text-[var(--text-secondary)] text-sm mt-1">Enter your new password</p>
        </div>
        <div className="bg-[var(--bg-card)] backdrop-blur-xl border border-[var(--border)] rounded-xl p-6 shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                New password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
                placeholder="••••••••"
              />
            </div>
            {message && (
              <p
                className={`text-sm ${
                  message.type === "success" ? "text-[var(--success-text)]" : "text-[var(--danger-text)]"
                }`}
              >
                {message.text}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-foreground)] font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
            >
              {loading ? "Updating..." : "Update password"}
            </button>
          </form>
          <p className="mt-4 text-center">
            <Link href="/login" className="text-sm text-[var(--accent-text)] hover:underline">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
