import type { PostHog } from "posthog-js";

type PostHogCallback = (posthog: PostHog) => void;

let instance: PostHog | null = null;
let loading: Promise<PostHog | null> | null = null;
const pending: PostHogCallback[] = [];

function getToken() {
  return process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
}

export function loadPostHog(): Promise<PostHog | null> {
  const token = getToken();
  if (!token || typeof window === "undefined") return Promise.resolve(null);
  if (!loading) {
    loading = import("posthog-js")
      .then(({ default: posthog }) => {
        posthog.init(token, {
          api_host: "/ingest",
          ui_host: "https://us.posthog.com",
          defaults: "2026-08-30",
        });
        instance = posthog;
        for (const callback of pending.splice(0)) callback(posthog);
        return posthog;
      })
      .catch(() => {
        loading = null;
        return null;
      });
  }
  return loading;
}

/** Runs now if PostHog is loaded, otherwise queues until `loadPostHog` finishes. */
export function withPostHog(callback: PostHogCallback) {
  if (!getToken()) return;
  if (instance) {
    callback(instance);
    return;
  }
  pending.push(callback);
}

/** Keeps posthog-js out of the first-load bundle: fetch it after `load`, once the main thread is idle. */
export function loadPostHogWhenIdle() {
  if (!getToken() || typeof window === "undefined") return;

  const schedule = () => {
    const run = () => void loadPostHog();
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(run, { timeout: 4000 });
    } else {
      setTimeout(run, 1);
    }
  };

  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
}
