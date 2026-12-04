"use server";

import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/admin";

const FEEDBACK_TO = "support@timvo.work";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function submitDesktopBetaFeedback(formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  if (String(formData.get("company") ?? "").trim()) return { ok: true };

  const message = String(formData.get("message") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const platform = String(formData.get("platform") ?? "").trim();

  if (message.length < 4) return { error: "Tell us a bit more so we can act on it." };
  if (message.length > 2000) return { error: "Keep feedback under 2,000 characters." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "That email doesn’t look valid." };
  }
  const platformValue = ["macos", "windows", "web"].includes(platform) ? platform : null;

  const admin = createAdminClient();
  const { error } = await admin.from("desktop_beta_feedback").insert({
    email: email || null,
    message,
    platform: platformValue,
  });
  if (error) return { error: "Couldn’t save that. Try again in a moment." };

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.EMAIL_FROM ?? "onboarding@resend.dev";
  if (resendKey) {
    const resend = new Resend(resendKey);
    await resend.emails
      .send({
        from: fromEmail,
        to: FEEDBACK_TO,
        replyTo: email || undefined,
        subject: "Timvo desktop beta feedback",
        html: `<p><strong>Platform:</strong> ${escapeHtml(platformValue ?? "not specified")}</p>
        <p><strong>From:</strong> ${escapeHtml(email || "no email")}</p>
        <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>`,
      })
      .catch(() => undefined);
  }

  return { ok: true };
}
