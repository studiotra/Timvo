import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const posthogMock = vi.hoisted(() => ({
  init: vi.fn(),
  identify: vi.fn(),
  reset: vi.fn(),
}));

vi.mock("posthog-js", () => ({ default: posthogMock }));

describe("posthog-client", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN", "phc_test");
    vi.stubGlobal("window", {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("queues calls made before PostHog loads and flushes them in order after init", async () => {
    const { withPostHog, loadPostHog } = await import("./posthog-client");

    withPostHog((ph) => ph.identify("user-1"));
    withPostHog((ph) => ph.reset());
    expect(posthogMock.identify).not.toHaveBeenCalled();

    await loadPostHog();

    expect(posthogMock.init).toHaveBeenCalledWith("phc_test", {
      api_host: "/ingest",
      ui_host: "https://us.posthog.com",
      defaults: "2026-08-30",
    });
    expect(posthogMock.identify).toHaveBeenCalledWith("user-1");
    expect(posthogMock.reset).toHaveBeenCalledTimes(1);
    expect(posthogMock.identify.mock.invocationCallOrder[0]).toBeLessThan(
      posthogMock.reset.mock.invocationCallOrder[0],
    );
  });

  it("runs immediately once loaded and only initialises once", async () => {
    const { withPostHog, loadPostHog } = await import("./posthog-client");
    await loadPostHog();
    await loadPostHog();

    withPostHog((ph) => ph.identify("user-2"));

    expect(posthogMock.init).toHaveBeenCalledTimes(1);
    expect(posthogMock.identify).toHaveBeenCalledWith("user-2");
  });

  it("is a no-op without a project token", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN", "");
    const { withPostHog, loadPostHog } = await import("./posthog-client");

    withPostHog((ph) => ph.identify("user-3"));
    expect(await loadPostHog()).toBeNull();
    expect(posthogMock.init).not.toHaveBeenCalled();
    expect(posthogMock.identify).not.toHaveBeenCalled();
  });
});
