"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, DragEvent, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, CloudUpload, Expand, Images, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertBanner, EmptyState, ErrorState, PageLoader, Spinner } from "@/components/ui/states";
import { apiFetch } from "@/lib/api/client";
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from "@/lib/validation/schemas";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import type { PhotoDto } from "@/types";

interface EventDetail {
  id: string;
  name: string;
}

interface UploadParams {
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
  apiKey: string;
  cloudName: string;
}

export default function TeamEventPage() {
  const params = useParams<{ eventId: string }>();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [photos, setPhotos] = useState<PhotoDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [previewPhoto, setPreviewPhoto] = useState<PhotoDto | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [eventData, photoData] = await Promise.all([
        apiFetch<{ event: EventDetail }>(`/api/events/${params.eventId}`),
        apiFetch<{ photos: PhotoDto[] }>(`/api/events/${params.eventId}/photos`),
      ]);
      setEvent(eventData.event);
      setPhotos(photoData.photos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load event.");
    } finally {
      setLoading(false);
    }
  }, [params.eventId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [eventData, photoData] = await Promise.all([
          apiFetch<{ event: EventDetail }>(`/api/events/${params.eventId}`),
          apiFetch<{ photos: PhotoDto[] }>(`/api/events/${params.eventId}/photos`),
        ]);
        if (!active) return;
        setEvent(eventData.event);
        setPhotos(photoData.photos);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load event.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.eventId]);

  async function uploadToCloudinary(file: File, uploadParams: UploadParams) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", uploadParams.apiKey);
    formData.append("timestamp", String(uploadParams.timestamp));
    formData.append("signature", uploadParams.signature);
    formData.append("folder", uploadParams.folder);
    formData.append("allowed_formats", uploadParams.allowedFormats);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${uploadParams.cloudName}/image/upload`,
      { method: "POST", body: formData },
    );

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message ?? "Cloudinary upload failed.");
    }

    return result as {
      public_id: string;
      secure_url: string;
      bytes: number;
      format: string;
    };
  }

  async function processFiles(files: File[]) {
    if (files.length === 0) return;

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      for (const file of files) {
        if (!ALLOWED_MIME_TYPES.includes(file.type as (typeof ALLOWED_MIME_TYPES)[number])) {
          throw new Error(`${file.name} is not a supported image type.`);
        }
        if (file.size > MAX_FILE_SIZE) {
          throw new Error(`${file.name} exceeds the 10MB limit.`);
        }
      }

      const { uploadParams } = await apiFetch<{ uploadParams: UploadParams }>(
        `/api/events/${params.eventId}/photos?action=upload-signature`,
      );

      const addedPhotos: PhotoDto[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProgress(`Uploading ${i + 1} of ${files.length}: ${file.name}`);

        const uploaded = await uploadToCloudinary(file, uploadParams);
        const saved = await apiFetch<{ photo: PhotoDto }>(
          `/api/events/${params.eventId}/photos`,
          {
            method: "POST",
            body: JSON.stringify({
              publicId: uploaded.public_id,
              secureUrl: uploaded.secure_url,
              filename: file.name,
              mimeType: file.type,
              fileSize: uploaded.bytes,
            }),
          },
        );
        addedPhotos.push(saved.photo);
      }

      setPhotos((prev) => [...addedPhotos.reverse(), ...prev]);
      setSuccess(`${files.length} photo${files.length > 1 ? "s" : ""} uploaded successfully.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setProgress("");
    }
  }

  async function handleFileInput(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    await processFiles(files);
    e.target.value = "";
  }

  async function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragActive(false);
    if (uploading) return;
    const files = Array.from(e.dataTransfer.files ?? []);
    await processFiles(files);
  }

  if (loading) return <PageLoader message="Loading upload studio..." />;
  if (error && !event) return <ErrorState message={error} onRetry={loadData} />;
  if (!event) return null;

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/team"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition-colors hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to assigned events
        </Link>
        <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
          {event.name}
        </h1>
        <p className="mt-1.5 text-sm text-stone-500">
          Upload event photography directly to cloud storage. Only you and the studio admin can view your submissions.
        </p>
      </div>

      {success ? <AlertBanner variant="success" message={success} /> : null}
      {error ? <AlertBanner variant="error" message={error} /> : null}

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-xl font-semibold">Upload photos</CardTitle>
          <CardDescription>
            Drag and drop images below or click to browse from your device.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <label
            onDragOver={(e) => {
              e.preventDefault();
              if (!uploading) setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors",
              dragActive
                ? "border-[#9a6e3d] bg-[#f7efe4]/70"
                : "border-stone-300/90 bg-[#faf8f5] hover:border-stone-400 hover:bg-stone-100/60",
              uploading && "pointer-events-none opacity-80",
            )}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e5d4be] bg-[#f7efe4] text-[#8b6133]">
              {uploading ? (
                <Spinner className="h-5 w-5 border-[#e5d4be] border-t-[#8b6133]" />
              ) : (
                <CloudUpload className="h-6 w-6" />
              )}
            </div>
            <span className="mt-4 text-sm font-semibold text-stone-900">
              {uploading ? progress || "Uploading..." : "Drop photos here or click to select"}
            </span>
            <span className="mt-1.5 text-xs text-stone-500">
              Supports JPEG, PNG, and WEBP · Up to 10MB per image
            </span>
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              multiple
              className="sr-only"
              disabled={uploading}
              onChange={handleFileInput}
            />
          </label>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-stone-950">
            Your uploaded photos
          </h2>
          <Badge variant="muted">
            {photos.length} {photos.length === 1 ? "frame" : "frames"}
          </Badge>
        </div>

        {photos.length === 0 ? (
          <EmptyState
            title="No photos uploaded yet"
            description="Your uploaded frames for this event will appear here immediately."
            icon={<Images className="h-5 w-5" />}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {photos.map((photo) => (
              <Card key={photo.id} className="overflow-hidden">
                <CardContent className="p-3">
                  <button
                    type="button"
                    onClick={() => setPreviewPhoto(photo)}
                    className="group relative block w-full overflow-hidden rounded-xl bg-stone-100 cursor-pointer"
                  >
                    <Image
                      src={photo.thumbnailUrl}
                      alt={photo.filename}
                      width={400}
                      height={400}
                      className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                      <Expand className="h-3.5 w-3.5" />
                    </span>
                  </button>
                  <div className="mt-3 space-y-1">
                    <p className="truncate text-sm font-medium text-stone-900">
                      {photo.filename}
                    </p>
                    <p className="text-xs text-stone-500">
                      {formatBytes(photo.fileSize)} · {formatDate(photo.createdAt)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {previewPhoto ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/92 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="flex items-center justify-between pb-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-medium">{previewPhoto.filename}</p>
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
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
