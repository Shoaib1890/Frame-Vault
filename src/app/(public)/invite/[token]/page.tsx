"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { Camera, MailCheck } from "lucide-react";
import { PublicShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertBanner, PageLoader } from "@/components/ui/states";
import { apiFetch } from "@/lib/api/client";

interface InviteDetails {
  email: string;
  name: string;
  eventId: string;
  eventName: string;
}

export default function AcceptInvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [invite, setInvite] = useState<InviteDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await apiFetch<{ invite: InviteDetails }>(
          `/api/invite/${params.token}`,
        );
        if (!active) return;
        setInvite(data.invite);
        setName(data.invite.name);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "This invite link is invalid or has expired.",
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    try {
      const data = await apiFetch<{ eventId: string }>(
        `/api/invite/${params.token}`,
        {
          method: "POST",
          body: JSON.stringify({ name, password, confirmPassword }),
        },
      );
      router.replace(`/team/events/${data.eventId}`);
      router.refresh();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not complete account setup.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicShell showFooter={false}>
      <div className="mx-auto flex min-h-[calc(100vh-73px)] max-w-md flex-col justify-center px-4 py-12">
        {loading ? (
          <PageLoader message="Verifying your invite..." />
        ) : !invite ? (
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#e5d4be] bg-[#f7efe4] text-[#8b6133]">
                <MailCheck className="h-5 w-5" />
              </div>
              <CardTitle className="font-serif text-2xl font-semibold">
                Invite unavailable
              </CardTitle>
              <CardDescription>{loadError}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Button asChild className="w-full" size="lg">
                <Link href="/login">Sign in to workspace</Link>
              </Button>
              <Button asChild variant="ghost" className="w-full">
                <Link href="/">Back to FrameVault</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="mb-8 text-center">
              <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#e5d4be] bg-[#f7efe4] px-3 py-1 text-xs font-medium text-[#7c562c]">
                <Camera className="h-3.5 w-3.5" />
                Photographer Invite
              </div>
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-stone-950">
                Join {invite.eventName}
              </h1>
              <p className="mt-2 text-sm text-stone-500">
                Set your password to activate your photographer account and start uploading.
              </p>
            </div>

            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">Complete your profile</CardTitle>
                <CardDescription>
                  You&apos;ve already been assigned to this event.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="invite-email">Email address</Label>
                    <Input
                      id="invite-email"
                      type="email"
                      value={invite.email}
                      disabled
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="invite-name">Your name</Label>
                    <Input
                      id="invite-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="invite-password">Create password</Label>
                    <Input
                      id="invite-password"
                      type="password"
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="invite-confirm">Confirm password</Label>
                    <Input
                      id="invite-confirm"
                      type="password"
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>

                  {submitError ? (
                    <AlertBanner variant="error" message={submitError} />
                  ) : null}

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={submitting}
                  >
                    {submitting ? "Activating account..." : "Activate & open event"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </PublicShell>
  );
}
