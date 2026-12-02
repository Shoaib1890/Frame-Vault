"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Expand, Images, Lock, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertBanner, EmptyState, ErrorState, PageLoader } from "@/components/ui/states";
import { apiFetch } from "@/lib/api/client";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import type { PhotoDto } from "@/types";

type FilterMode = "all" | "selected" | "unselected";

export default function AdminPhotoReviewPage() {
  const params = useParams<{ eventId: string }>();
  const [photos, setPhotos] = useState<PhotoDto[]>([]);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<PhotoDto | null>(null);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch<{ photos: PhotoDto[] }>(
        `/api/events/${params.eventId}/photos`,
      );
      setPhotos(data.photos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load photos.");
    } finally {
      setLoading(false);
    }
  }, [params.eventId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await apiFetch<{ photos: PhotoDto[] }>(
          `/api/events/${params.eventId}/photos`,
        );
        if (!active) return;
        setPhotos(data.photos);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load photos.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.eventId]);

  async function toggleSelection(photo: PhotoDto) {
    const nextSelected = !photo.selected;
    setError("");
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === photo.id ? { ...p, selected: nextSelected } : p,
      ),
    );
    setPreviewPhoto((prev) =>
      prev && prev.id === photo.id ? { ...prev, selected: nextSelected } : prev,
    );

    try {
      await apiFetch(`/api/photos/${photo.id}/selection`, {
        method: "PATCH",
        body: JSON.stringify({ selected: nextSelected }),
      });
    } catch (err) {
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photo.id ? { ...p, selected: photo.selected } : p,
        ),
      );
      setPreviewPhoto((prev) =>
        prev && prev.id === photo.id ? { ...prev, selected: photo.selected } : prev,
      );
      setError(err instanceof Error ? err.message : "Failed to update selection.");
    }
  }

  async function bulkSelect(selected: boolean) {
    const previousPhotos = photos;
    setBusy(true);
    setError("");
    setPhotos((prev) => prev.map((p) => ({ ...p, selected })));
    try {
      await apiFetch(`/api/events/${params.eventId}/photos/selection`, {
        method: "PATCH",
        body: JSON.stringify({ selected }),
      });
    } catch (err) {
      setPhotos(previousPhotos);
      setError(err instanceof Error ? err.message : "Failed to update selection.");
    } finally {
      setBusy(false);
    }
  }

  const selectedCount = photos.filter((p) => p.selected).length;
  const visiblePhotos = photos.filter((photo) => {
    if (filter === "selected") return photo.selected;
    if (filter === "unselected") return !photo.selected;
    return true;
  });

  if (loading) return <PageLoader message="Loading contact sheet..." />;
  if (error && photos.length === 0) {
    return <ErrorState message={error} onRetry={loadPhotos} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/admin/events/${params.eventId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition-colors hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to event
        </Link>

        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
              Photo curation
            </h1>
            <p className="mt-1.5 text-sm text-stone-500">
              {selectedCount} of {photos.length} frames selected for client gallery delivery.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={busy || photos.length === 0}
              onClick={() => bulkSelect(true)}
            >
              Select all
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={busy || selectedCount === 0}
              onClick={() => bulkSelect(false)}
            >
              Clear selection
            </Button>
            <Button asChild size="sm">
              <Link href={`/admin/events/${params.eventId}/gallery`}>
                <Lock className="h-3.5 w-3.5" />
                Manage gallery
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {error ? <AlertBanner variant="error" message={error} /> : null}

      {photos.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-4">
          <div className="inline-flex rounded-xl border border-stone-200/80 bg-white p-1">
            {(
              [
                { id: "all", label: `All (${photos.length})` },
                { id: "selected", label: `Selected (${selectedCount})` },
                { id: "unselected", label: `Unselected (${photos.length - selectedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  filter === tab.id
                    ? "bg-stone-900 text-stone-50"
                    : "text-stone-600 hover:text-stone-900",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-stone-500">
            Click a frame to toggle selection, or inspect full resolution with the zoom button.
          </p>
        </div>
      ) : null}

      {photos.length === 0 ? (
        <EmptyState
          title="No photos uploaded yet"
          description="Assigned photographers can upload photos to this event from their workspace."
          icon={<Images className="h-5 w-5" />}
        />
      ) : visiblePhotos.length === 0 ? (
        <EmptyState
          title={`No ${filter} photos`}
          description="Switch the filter above to view other uploaded frames."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visiblePhotos.map((photo) => (
            <Card
              key={photo.id}
              className={cn(
                "overflow-hidden transition-all",
                photo.selected
                  ? "border-[#9a6e3d] ring-2 ring-[#9a6e3d]/25"
                  : "hover:border-stone-300",
              )}
            >
              <CardContent className="p-3">
                <div className="group relative overflow-hidden rounded-xl bg-stone-100">
                  <button
                    type="button"
                    className="block w-full text-left cursor-pointer"
                    onClick={() => toggleSelection(photo)}
                  >
                    <Image
                      src={photo.thumbnailUrl}
                      alt={photo.filename}
                      width={400}
                      height={400}
                      className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div
                      className={cn(
                        "absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full border transition-colors",
                        photo.selected
                          ? "border-stone-900 bg-stone-900 text-[#e4c392] shadow-sm"
                          : "border-white/80 bg-black/35 text-white hover:bg-black/55",
                      )}
                    >
                      {photo.selected ? <Check className="h-4 w-4" /> : null}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewPhoto(photo)}
                    aria-label={`Inspect ${photo.filename}`}
                    className="absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100 hover:bg-black/75 cursor-pointer"
                  >
                    <Expand className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-stone-900">
                      {photo.filename}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-stone-500">
                      {photo.uploadedBy.name} · {formatBytes(photo.fileSize)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-400">
                      {formatDate(photo.createdAt)}
                    </p>
                  </div>
                  <Badge variant={photo.selected ? "default" : "muted"} className="shrink-0">
                    {photo.selected ? "Selected" : "Hold"}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {previewPhoto ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/92 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="flex items-center justify-between text-white pb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="text-sm font-medium">{previewPhoto.filename}</p>
              <p className="text-xs text-stone-400">
                Uploaded by {previewPhoto.uploadedBy.name} · {formatBytes(previewPhoto.fileSize)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={previewPhoto.selected ? "secondary" : "accent"}
                onClick={() => toggleSelection(previewPhoto)}
              >
                {previewPhoto.selected ? "Remove selection" : "Select for gallery"}
              </Button>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="flex flex-1 items-center justify-center">
            <Image
              src={previewPhoto.storageUrl}
              alt={previewPhoto.filename}
              width={1600}
              height={1200}
              className="max-h-[84vh] w-auto max-w-full rounded-lg object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
