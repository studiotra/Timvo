"use client";

import { MarketingNav } from "@/components/marketing-nav";
import { DesktopBetaFeedback } from "@/components/desktop-beta-feedback";

type Props = {
  macUrl: string | null;
  winUrl: string | null;
  releasesUrl: string;
  versionLabel: string | null;
};

export function DesktopDownloadPage({ macUrl, winUrl, releasesUrl, versionLabel }: Props) {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0a0e17] text-[#f4f6fb]">
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 70% 45% at 50% -5%, rgba(99,102,241,0.2), transparent 55%), linear-gradient(180deg, #0a0e17 0%, #0d1424 45%, #0a0e17 100%)",
        }}
      />

      <MarketingNav active="download" />

      <main className="relative z-10 mx-auto max-w-lg px-5 pb-24 pt-10 md:px-10">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-indigo-300/70">
          Public beta
        </p>
        <h1
          className="mt-3 text-3xl font-bold tracking-tight text-white md:text-4xl"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Desktop timer
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-white/55">
          Menubar and tray timer for macOS and Windows. Same clock as the web app and Slack.
          This beta is open so we can hear what to fix before a full release.
        </p>

        <div className="mt-8 space-y-4">
          {versionLabel && (
            <p className="text-sm text-white/45">
              Build <span className="font-mono text-white/70">{versionLabel}</span>
            </p>
          )}

          <div className="grid gap-3">
            {macUrl ? (
              <a
                href={macUrl}
                className="rounded-xl bg-indigo-500 px-4 py-3.5 text-center text-sm font-semibold text-white transition hover:bg-indigo-400"
              >
                Download for macOS (.dmg)
              </a>
            ) : (
              <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-center text-sm text-white/45">
                macOS build coming soon
              </p>
            )}
            {winUrl ? (
              <a
                href={winUrl}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-3.5 text-center text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Download for Windows (.exe)
              </a>
            ) : (
              <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-center text-sm text-white/45">
                Windows build coming soon
              </p>
            )}
          </div>

          {macUrl && (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-sm leading-relaxed text-white/55">
              <p className="font-medium text-white/75">macOS unsigned beta</p>
              <p className="mt-1.5">
                After installing, if macOS says Timvo is “damaged”, clear the quarantine flag
                (not actual corruption):
              </p>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-black/40 px-3 py-2 font-mono text-[12px] text-indigo-100/90">
                xattr -cr /Applications/Timvo.app
              </pre>
              <p className="mt-2 text-white/40">Then open Timvo again from Applications.</p>
            </div>
          )}

          <a
            href={releasesUrl}
            target="_blank"
            rel="noreferrer"
            className="block text-center text-sm text-white/45 underline decoration-white/20 underline-offset-2 hover:text-white/70"
          >
            All releases on GitHub
          </a>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 text-sm text-white/50">
            <p className="font-medium text-white/70">Install notes</p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>macOS: open the DMG, drag Timvo to Applications. Allow Accessibility for hotkeys.</li>
              <li>Sign in with your Timvo account. The app talks to https://www.timvo.work.</li>
              <li>Unsigned builds may need System Settings → Privacy → Open Anyway.</li>
              <li>Solo and Team plans include the desktop timer.</li>
            </ul>
          </div>
        </div>

        <DesktopBetaFeedback />
      </main>
    </div>
  );
}
