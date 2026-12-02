import Link from "next/link";
import { ArrowRight, Calendar, Lock, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { getSessionFromCookies } from "@/lib/auth/session";
import { listEventsForUser } from "@/server/services/event.service";
import { formatDate } from "@/lib/utils";
import { redirect } from "next/navigation";
import { Role } from "@/generated/prisma/client";

export default async function AdminEventsPage() {
  const session = await getSessionFromCookies();
  if (!session || session.role !== Role.ADMIN) redirect("/team");

  const events = await listEventsForUser(session.userId, session.role);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a6e3d]">
            Event Directory
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
            Events
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            Organize photography assignments, curate selections, and manage client galleries.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/events/new">
            <Plus className="h-4 w-4" />
            New event
          </Link>
        </Button>
      </div>

      {events.length === 0 ? (
        <EmptyState
          title="No events created yet"
          description="Create your first photography event to assign team members and start collecting uploads."
          icon={<Calendar className="h-5 w-5" />}
          action={
            <Button asChild>
              <Link href="/admin/events/new">
                <Plus className="h-4 w-4" />
                Create event
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {events.map((event) => (
            <Card
              key={event.id}
              className="transition-colors hover:border-stone-300"
            >
              <CardContent className="flex flex-col gap-5 p-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/admin/events/${event.id}`}
                      className="font-serif text-xl font-semibold text-stone-950 hover:text-[#8b6133] transition-colors"
                    >
                      {event.name}
                    </Link>
                    <Badge
                      variant={
                        event.galleryStatus === "published"
                          ? "success"
                          : event.galleryStatus === "draft"
                            ? "warning"
                            : "muted"
                      }
                    >
                      {event.galleryStatus === "published"
                        ? "Published"
                        : event.galleryStatus === "draft"
                          ? "Draft"
                          : "No gallery"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-stone-500">
                    Created {formatDate(event.createdAt)}
                  </p>
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    <Badge variant="muted">
                      {event.photoCount} {event.photoCount === 1 ? "photo" : "photos"} uploaded
                    </Badge>
                    <Badge variant="default">
                      {event.selectedCount} curated
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/events/${event.id}?tab=publish`}>
                      <Lock className="h-3.5 w-3.5" />
                      {event.galleryStatus === "published" ? "Share gallery" : "Publish"}
                    </Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href={`/admin/events/${event.id}`}>
                      Open studio
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
