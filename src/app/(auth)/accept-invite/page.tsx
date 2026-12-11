import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getInviteByToken, acceptInvite } from "@/app/actions/client-invites";
import { AcceptInviteForm } from "./accept-invite-form";
import { TimvoLogo } from "@/components/timvo-logo";

type Props = { searchParams: Promise<{ token?: string }> };

export default async function AcceptInvitePage({ searchParams }: Props) {
  const { token } = await searchParams;
  if (!token?.trim()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)] px-4">
        <div className="w-full max-w-md text-center">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Invalid invite link</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            This invite link is missing or invalid. Please request a new one.
          </p>
          <Link href="/login" className="mt-6 inline-block text-[var(--accent-text)] hover:underline font-medium">
            Go to sign in
          </Link>
        </div>
      </div>
    );
  }

  const invite = await getInviteByToken(token);
  if (!invite) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)] px-4">
        <div className="w-full max-w-md text-center">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Invite expired or invalid</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            This invite has expired or has already been used. Please request a new one.
          </p>
          <Link href="/login" className="mt-6 inline-block text-[var(--accent-text)] hover:underline font-medium">
            Go to sign in
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const result = await acceptInvite(token);
    if (result.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)] px-4">
          <div className="w-full max-w-md text-center">
            <h1 className="text-xl font-bold text-[var(--text-primary)]">Setup failed</h1>
            <p className="mt-2 text-sm text-[var(--danger-text)]">{result.error}</p>
            <Link href={`/accept-invite?token=${token}`} className="mt-6 inline-block text-[var(--accent-text)] hover:underline font-medium">
              Try again
            </Link>
          </div>
        </div>
      );
    }
    redirect("/client");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)] px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center">
            <TimvoLogo variant="logo" height={40} />
          </div>
          <p className="text-[var(--text-secondary)] text-sm mt-3">
            Set up your account to view time records for {invite.clientName}
          </p>
        </div>
        <AcceptInviteForm token={token} email={invite.email} clientName={invite.clientName} />
      </div>
    </div>
  );
}
