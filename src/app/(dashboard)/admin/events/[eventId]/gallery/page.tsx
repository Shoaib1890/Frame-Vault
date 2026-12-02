"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  MessageSquareShare,
  RefreshCw,
  Send,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertBanner, ErrorState, PageLoader, Spinner } from "@/components/ui/states";
import { apiFetch } from "@/lib/api/client";
import { copyToClipboard, generateSixDigitPin } from "@/lib/clipboard";
import type { GalleryDto } from "@/types";

export default function AdminGalleryPage() {
  const params = useParams<{ eventId: string }>();
  const [gallery, setGallery] = useState<GalleryDto | null>(null);
  const [pin, setPin] = useState(() => generateSixDigitPin());
  const [lastKnownPin, setLastKnownPin] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [messageCopied, setMessageCopied] = useState(false);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch<{ gallery: GalleryDto | null }>(
        `/api/events/${params.eventId}/gallery`,
      );
      setGallery(data.gallery);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load gallery.");
    } finally {
      setLoading(false);
    }
  }, [params.eventId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await apiFetch<{ gallery: GalleryDto | null }>(
          `/api/events/${params.eventId}/gallery`,
        );
        if (!active) return;
        setGallery(data.gallery);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load gallery.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.eventId]);

  async function saveAndPublish(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const wasPublished = Boolean(gallery?.published);
      const saved = await apiFetch<{ gallery: GalleryDto }>(
        `/api/events/${params.eventId}/gallery`,
        {
          method: gallery ? "PATCH" : "POST",
          body: JSON.stringify({ pin, publish: true }),
        },
      );

      setGallery(saved.gallery);
      setLastKnownPin(pin);
      setSuccess(
        wasPublished
          ? "Gallery PIN updated and synced."
          : "Gallery published! Copy the client message below to share link + PIN.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish gallery.");
    } finally {
      setBusy(false);
    }
  }

  function publicGalleryUrl() {
    if (!gallery) return "";
    if (typeof window !== "undefined") {
      return `${window.location.origin}/gallery/${gallery.slug}`;
    }
    return gallery.shareUrl;
  }

  async function copyUrl() {
    const url = publicGalleryUrl();
    if (!url) return;
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopied(true);
      setSuccess("Shareable gallery link copied to clipboard.");
      setTimeout(() => setCopied(false), 2000);
    }
  }

  async function copyClientMessage() {
    const url = publicGalleryUrl();
    if (!url) return;
    const lines = [
      "Your event photos are ready to view!",
      "",
      `Gallery link: ${url}`,
      lastKnownPin ? `Access PIN: ${lastKnownPin}` : "Access PIN: (enter your 6-digit PIN)",
    ];
    const ok = await copyToClipboard(lines.join("\n"));
    if (ok) {
      setMessageCopied(true);
      setSuccess("Client message copied — ready to paste into WhatsApp, text, or email.");
      setTimeout(() => setMessageCopied(false), 2500);
    }
  }

  if (loading) return <PageLoader message="Loading gallery settings..." />;
  if (error && !gallery) return <ErrorState message={error} onRetry={loadGallery} />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href={`/admin/events/${params.eventId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition-colors hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to event studio
        </Link>
        <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
          Client gallery delivery
        </h1>
        <p className="mt-1.5 text-sm text-stone-500">
          Set a 6-digit PIN and publish your curated photos in one click.
        </p>
      </div>

      {success ? <AlertBanner variant="success" message={success} /> : null}
      {error ? <AlertBanner variant="error" message={error} /> : null}

      {gallery?.published ? (
        <Card className="overflow-hidden border-emerald-200/80">
          <div className="border-b border-emerald-200/60 bg-emerald-50/70 px-6 py-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                Client gallery is live
              </div>
              <Badge variant="default">
                {gallery.selectedPhotoCount} curated{" "}
                {gallery.selectedPhotoCount === 1 ? "photo" : "photos"}
              </Badge>
            </div>
          </div>
          <CardContent className="space-y-4 p-6">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={publicGalleryUrl()}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Shareable client gallery URL"
                className="flex-1 rounded-lg border border-stone-200 bg-[#faf8f5] px-3.5 py-2 font-mono text-xs text-stone-800"
              />
              <Button variant="outline" size="sm" onClick={copyUrl}>
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy link
                  </>
                )}
              </Button>
            </div>

            {lastKnownPin ? (
              <div className="rounded-xl border border-[#e5d4be] bg-[#faf4ec] px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7c562c]">
                  Active Client PIN
                </p>
                <p className="mt-0.5 font-mono text-xl font-semibold tracking-[0.3em] text-stone-950">
                  {lastKnownPin}
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button variant="accent" onClick={copyClientMessage}>
                {messageCopied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Client message copied!
                  </>
                ) : (
                  <>
                    <MessageSquareShare className="h-4 w-4" />
                    Copy client message{lastKnownPin ? " (Link + PIN)" : ""}
                  </>
                )}
              </Button>
              <Button asChild variant="outline">
                <a href={publicGalleryUrl()} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  Preview client gallery
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-serif text-xl font-semibold">
            <KeyRound className="h-4 w-4 text-[#9a6e3d]" />
            {gallery?.published ? "Change gallery PIN" : "Set PIN & publish gallery"}
          </CardTitle>
          <CardDescription>
            PINs are securely hashed with bcrypt and never stored in plain text.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveAndPublish} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="pin">6-digit gallery PIN</Label>
                <button
                  type="button"
                  onClick={() => setPin(generateSixDigitPin())}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#8b6133] hover:underline cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Generate random PIN
                </button>
              </div>
              <Input
                id="pin"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="482917"
                className="font-mono text-lg tracking-[0.3em]"
                required
              />
            </div>

            <Button type="submit" disabled={busy || pin.length !== 6}>
              {busy ? (
                <>
                  <Spinner className="h-4 w-4 border-stone-500 border-t-white" />
                  {gallery?.published ? "Updating..." : "Publishing..."}
                </>
              ) : gallery?.published ? (
                "Update PIN & sync photos"
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Set PIN &amp; publish gallery
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
