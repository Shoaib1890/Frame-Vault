import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Camera,
  FolderOpen,
  Globe,
  Plus,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { getSessionFromCookies } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { getAdminDashboardStats } from "@/server/services/event.service";
import { Role } from "@/generated/prisma/client";

export default async function AdminDashboardPage() {
  const session = await getSessionFromCookies();
  if (!session || session.role !== Role.ADMIN) redirect("/team");

  const stats = await getAdminDashboardStats(session.userId);

  const metrics = [
    {
      label: "Total events",
      value: stats.totalEvents,
      icon: Calendar,
      hint: "Active workspaces",
    },
    {
      label: "Uploaded photos",
      value: stats.totalPhotos,
      icon: Camera,
      hint: "Across all events",
    },
    {
      label: "Published galleries",
      value: stats.publishedGalleries,
      icon: Globe,
      hint: "Live for clients",
    },
    {
      label: "Recent events",
      value: stats.recentEvents.length,
      icon: FolderOpen,
      hint: "Latest activity",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a6e3d]">
            Studio Admin
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
            Studio overview
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            Manage photography events, review team uploads, and publish private client galleries.
          </p>
        </div>

        <Button asChild>
          <Link href="/admin/events/new">
            <Plus className="h-4 w-4" />
            New event
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((item) => (
          <Card key={item.label}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-[0.08em] text-stone-500">
                  {item.label}
                </p>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e5d4be] bg-[#f7efe4] text-[#8b6133]">
                  <item.icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-4 font-serif text-4xl font-semibold tracking-tight text-stone-950">
                {item.value}
              </div>
              <p className="mt-1 text-xs text-stone-400">{item.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-stone-100 pb-5">
          <div>
            <CardTitle className="font-serif text-xl font-semibold">Recent events</CardTitle>
            <CardDescription className="mt-1">
              Jump directly into photo curation or gallery publishing.
            </CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/events">
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="pt-5">
          {stats.recentEvents.length === 0 ? (
            <EmptyState
              title="No events yet"
              description="Create your first event to start assigning photographers and collecting photos."
              icon={<Calendar className="h-5 w-5" />}
              action={
                <Button asChild>
                  <Link href="/admin/events/new">
                    <Plus className="h-4 w-4" />
                    Create first event
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-stone-100">
              {stats.recentEvents.map((event) => (
                <Link
                  key={event.id}
                  href={`/admin/events/${event.id}`}
                  className="group flex items-center justify-between gap-4 py-4 transition-colors first:pt-1 last:pb-1 hover:bg-stone-50/70 -mx-3 px-3 rounded-xl"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-stone-900 group-hover:text-[#7c562c] transition-colors">
                      {event.name}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {event.photoCount} uploaded {event.photoCount === 1 ? "photo" : "photos"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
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
                    <ArrowRight className="h-4 w-4 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-stone-700" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
