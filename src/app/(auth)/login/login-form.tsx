"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loadBrowserClient } from "@/lib/supabase/load-client";
import { TimvoLogo } from "@/components/timvo-logo";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_invite: "Invalid invite link.",
  invalid_or_expired_invite: "Invite expired or already used.",
  auth_failed: "Login failed. The invite link may have expired.",
  auth: "Authentication error.",
};

export function LoginForm({
  error,
  next,
  signupContractor = false,
}: {
  error: string | null;
  next?: string | null;
  signupContractor?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(signupContractor);
  const [loginMode, setLoginMode] = useState<"password" | "magic">("password");
  const [showForgotPw, setShowForgotPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const errorMsg = error ? (ERROR_MESSAGES[error] ?? error) : null;

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const supabase = await loadBrowserClient();
      if (isSignUp) {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;
        setMessage({ type: "success", text: "Check your email for the confirmation link." });
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        router.push(next || "/");
        router.refresh();
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Something went wrong",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleMagicLinkSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const supabase = await loadBrowserClient();
      const { error: err } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next || "/")}`,
        },
      });
      if (err) throw err;
      setMessage({ type: "success", text: "Check your email for the magic link to sign in." });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Something went wrong",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const supabase = await loadBrowserClient();
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (err) throw err;
      setMessage({ type: "success", text: "Check your email for the password reset link." });
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Something went wrong",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)] px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <a href="/welcome" className="inline-flex justify-center hover:opacity-90 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:items-center">
            <TimvoLogo variant="logo" surface="auto" height={40} priority />
          </a>
          <p className="text-[var(--text-secondary)] text-sm mt-3">See what your time is really worth — not just how long you worked.</p>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3">
          <Link
            href="/login?signup=contractor"
            className={`rounded-xl border px-4 py-4 text-center transition [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:items-center ${
              isSignUp
                ? "border-[var(--accent)] bg-[var(--accent-bg)] shadow-lg"
                : "border-[var(--border)] bg-[var(--bg-card)]/50 hover:border-[var(--accent-border)]"
            }`}
          >
            <p className="text-[15px] font-semibold text-[var(--text-primary)]">Contractor</p>
            <p className="mt-1 text-sm leading-snug text-[var(--text-secondary)]">
              Freelancer or solo business — track time &amp; invoice clients
            </p>
          </Link>
          <Link
            href="/signup/organization"
            className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)]/50 px-4 py-4 text-center transition hover:border-[var(--accent-border)] hover:bg-[var(--accent-bg)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:items-center"
          >
            <p className="text-[15px] font-semibold text-[var(--text-primary)]">Agency</p>
            <p className="mt-1 text-sm leading-snug text-[var(--text-secondary)]">
              Team workspace — staff, contractors &amp; timesheets
            </p>
          </Link>
        </div>

        <div className="bg-[var(--bg-card)] backdrop-blur-xl border border-[var(--border)] rounded-xl p-6 shadow-xl">
          {(errorMsg || message) && (
            <p
              className={`mb-4 text-sm ${
                errorMsg || message?.type === "error" ? "text-[var(--danger-text)]" : "text-[var(--success-text)]"
              }`}
            >
              {errorMsg ?? message?.text}
            </p>
          )}

          {showForgotPw ? (
            <>
              <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">Reset password</h2>
              <p className="text-sm text-[var(--text-secondary)] mb-4">
                Enter your email and we&apos;ll send you a link to reset your password.
              </p>
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label htmlFor="forgot-email" className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                    Email
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
                    placeholder="you@example.com"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-foreground)] font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                >
                  {loading ? "Sending..." : "Send reset link"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForgotPw(false)}
                  className="w-full py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                >
                  ← Back to sign in
                </button>
              </form>
            </>
          ) : loginMode === "magic" ? (
            <>
              <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">Sign in with magic link</h2>
              <form onSubmit={handleMagicLinkSubmit} className="space-y-4">
                <div>
                  <label htmlFor="magic-email" className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                    Email
                  </label>
                  <input
                    id="magic-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
                    placeholder="you@example.com"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-foreground)] font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                >
                  {loading ? "Sending..." : "Email me a magic link"}
                </button>
                <button
                  type="button"
                  onClick={() => setLoginMode("password")}
                  className="w-full py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                >
                  Sign in with password instead
                </button>
              </form>
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
                {isSignUp ? "Sign up as Contractor" : "Sign in"}
              </h2>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required={!isSignUp}
                    minLength={6}
                    className="w-full px-3 py-2 bg-[var(--bg-field)] border border-[var(--border-control)] rounded-lg text-base pointer-fine:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus:border-transparent"
                    placeholder="••••••••"
                  />
                  {!isSignUp && (
                    <button
                      type="button"
                      onClick={() => setShowForgotPw(true)}
                      className="mt-1.5 text-xs text-[var(--accent-text)] hover:underline [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-foreground)] font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                >
                  {loading ? "Please wait..." : isSignUp ? "Create contractor account" : "Sign in"}
                </button>
                <button
                  type="button"
                  onClick={() => setLoginMode("magic")}
                  className="w-full py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                >
                  Sign in with magic link instead
                </button>
              </form>
              <p className="mt-4 text-center text-sm text-[var(--text-secondary)]">
                {isSignUp ? "Already have an account? " : "Don't have an account? "}
                <button
                  type="button"
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="text-[var(--accent-text)] hover:underline font-medium [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]"
                >
                  {isSignUp ? "Sign in" : "Sign up as contractor"}
                </button>
              </p>
            </>
          )}
        </div>
        <p className="mt-4 text-center text-sm text-[var(--text-muted)]">
          <Link href="/guide" className="text-[var(--accent-text)] hover:underline">
            Help center &amp; setup guide
          </Link>
        </p>
      </div>
    </div>
  );
}
