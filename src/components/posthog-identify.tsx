"use client";

import { useEffect } from "react";
import { withPostHog } from "@/lib/posthog-client";

export function PostHogIdentify({
  userId,
  email,
  accountType,
}: {
  userId: string;
  email?: string | null;
  accountType: "contractor" | "organization" | "client";
}) {
  useEffect(() => {
    withPostHog((posthog) => {
      posthog.identify(userId, {
        email: email ?? undefined,
        account_type: accountType,
      });
    });
  }, [userId, email, accountType]);

  return null;
}

export function resetPostHog() {
  withPostHog((posthog) => posthog.reset());
}
