"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertBanner } from "@/components/ui/states";
import { apiFetch } from "@/lib/api/client";

export default function NewEventPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const data = await apiFetch<{ event: { id: string } }>("/api/events", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      router.push(`/admin/events/${data.event.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create event.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <Link
          href="/admin/events"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition-colors hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to events
        </Link>
        <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-stone-950">
          Create new event
        </h1>
        <p className="mt-1.5 text-sm text-stone-500">
          Set up an event workspace to assign photographers and deliver a curated gallery.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Event details</CardTitle>
          <CardDescription>
            This title will also appear as the heading on the client&apos;s published gallery.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name">Event name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sophia & Daniel — Autumn Estate Wedding"
                autoFocus
                required
              />
            </div>

            {error ? <AlertBanner variant="error" message={error} /> : null}

            <div className="flex items-center gap-3 pt-1">
              <Button type="submit" disabled={loading || !name.trim()}>
                {loading ? "Creating event..." : "Create event"}
              </Button>
              <Button asChild type="button" variant="ghost">
                <Link href="/admin/events">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
