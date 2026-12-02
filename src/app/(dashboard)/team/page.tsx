import Link from "next/link";
import { ArrowRight, Camera, FolderKanban } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { getSessionFromCookies } from "@/lib/auth/session";
import { listEventsForUser } from "@/server/services/event.service";
import { formatDate } from "@/lib/utils";
import { redirect } from "next/navigation";
import { Role } from "@/generated/prisma/client";

export default async function TeamEventsPage() {
  const session = await getSessionFromCookies();
  if (!session || session.role !== Role.TEAM_MEMBER) redirect("/admin");

  const events = await listEventsForUser(session.userId, session.role);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a6e3d]">
          Photographer Workspace
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
          Assigned events
        </h1>
        <p className="mt-2 text-sm text-stone-500">
          Upload event photography directly to your assigned workspaces and track your submissions.
        </p>
      </div>

      {events.length === 0 ? (
        <EmptyState
          title="No assigned events yet"
          description="Once a studio admin assigns you to an event, it will appear here for photo uploads."
          icon={<FolderKanban className="h-5 w-5" />}
        />
      ) : (
        <div className="grid gap-4">
          {events.map((event) => (
            <Card
              key={event.id}
              className="transition-colors hover:border-stone-300"
            >
              <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-stone-950">
                    {event.name}
                  </h2>
                  <p className="mt-1 text-xs text-stone-500">
                    Assigned event · Created {formatDate(event.createdAt)}
                  </p>
                  <div className="mt-3">
                    <Badge variant="default">
                      <Camera className="h-3 w-3" />
                      {event.photoCount} {event.photoCount === 1 ? "photo" : "photos"} uploaded by you
                    </Badge>
                  </div>
                </div>
                <Button asChild>
                  <Link href={`/team/events/${event.id}`}>
                    Open upload studio
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
