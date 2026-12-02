"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ChangeEvent,
  DragEvent,
  FormEvent,
  Suspense,
  useCallback,
  useEffect,
  useState,
} from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CloudUpload,
  Copy,
  Expand,
  ExternalLink,
  Images,
  KeyRound,
  Link2,
  MessageSquareShare,
  RefreshCw,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertBanner,
  EmptyState,
  ErrorState,
  PageLoader,
  Spinner,
} from "@/components/ui/states";
import { apiFetch } from "@/lib/api/client";
import { copyToClipboard, generateSixDigitPin } from "@/lib/clipboard";
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from "@/lib/validation/schemas";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import type { GalleryDto, PhotoDto } from "@/types";

type StudioTab = "photos" | "team" | "publish";
type PhotoFilter = "all" | "selected" | "unselected";

interface EventDetail {
  id: string;
  name: string;
  photoCount: number;
  selectedCount: number;
  galleryStatus: string;
  members: { id: string; name: string; email: string }[];
  gallery: {
    slug: string;
    published: boolean;
    shareUrl: string;
  } | null;
}

interface UploadParams {
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
  apiKey: string;
  cloudName: string;
}

interface PendingInvite {
  email: string;
  invitePath: string;
}

function formatGalleryStatus(status: string) {
  if (status === "published") return "Published";
  if (status === "draft") return "Draft";
  return "No gallery";
}

function EventStudioInner() {
  const params = useParams<{ eventId: string }>();
  const searchParams = useSearchParams();

  const initialTabParam = searchParams.get("tab");
  const initialTab: StudioTab =
    initialTabParam === "team" || initialTabParam === "publish"
      ? initialTabParam
      : "photos";

  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [photos, setPhotos] = useState<PhotoDto[]>([]);
  const [gallery, setGallery] = useState<GalleryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Photos & upload state
  const [filter, setFilter] = useState<PhotoFilter>("all");
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<PhotoDto | null>(null);

  // Team state
  const [memberEmail, setMemberEmail] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [pendingInvite, setPendingInvite] = useState<PendingInvite | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [copyingMemberId, setCopyingMemberId] = useState<string | null>(null);

  // Publish & share state
  const [pin, setPin] = useState(() => generateSixDigitPin());
  const [lastKnownPin, setLastKnownPin] = useState<string | null>(null);
  const [publishBusy, setPublishBusy] = useState(false);
  const [urlCopied, setUrlCopied] = useState(false);
  const [messageCopied, setMessageCopied] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setError("");
    try {
      const [eventData, photoData, galleryData] = await Promise.all([
        apiFetch<{ event: EventDetail }>(`/api/events/${params.eventId}`),
        apiFetch<{ photos: PhotoDto[] }>(`/api/events/${params.eventId}/photos`),
        apiFetch<{ gallery: GalleryDto | null }>(
          `/api/events/${params.eventId}/gallery`,
        ),
      ]);
      setEvent(eventData.event);
      setPhotos(photoData.photos);
      setGallery(galleryData.gallery);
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
        const [eventData, photoData, galleryData] = await Promise.all([
          apiFetch<{ event: EventDetail }>(`/api/events/${params.eventId}`),
          apiFetch<{ photos: PhotoDto[] }>(`/api/events/${params.eventId}/photos`),
          apiFetch<{ gallery: GalleryDto | null }>(
            `/api/events/${params.eventId}/gallery`,
          ),
        ]);
        if (!active) return;
        setEvent(eventData.event);
        setPhotos(photoData.photos);
        setGallery(galleryData.gallery);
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

  // --- Photo Upload & Curation ---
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
    };
  }

  async function processUploadFiles(files: File[]) {
    if (files.length === 0) return;

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      for (const file of files) {
        if (
          !ALLOWED_MIME_TYPES.includes(
            file.type as (typeof ALLOWED_MIME_TYPES)[number],
          )
        ) {
          throw new Error(`${file.name} is not a supported image type.`);
        }
        if (file.size > MAX_FILE_SIZE) {
          throw new Error(`${file.name} exceeds the 10MB limit.`);
        }
      }

      // Fetch one upload signature and reuse it across the whole batch
      const { uploadParams } = await apiFetch<{ uploadParams: UploadParams }>(
        `/api/events/${params.eventId}/photos?action=upload-signature`,
      );

      const addedPhotos: PhotoDto[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress(`Uploading ${i + 1} of ${files.length}: ${file.name}`);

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
      setSuccess(
        `Uploaded ${files.length} photo${files.length > 1 ? "s" : ""} and selected them for delivery.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setUploadProgress("");
    }
  }

  async function handleFileInput(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    await processUploadFiles(files);
    e.target.value = "";
  }

  async function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragActive(false);
    if (uploading) return;
    const files = Array.from(e.dataTransfer.files ?? []);
    await processUploadFiles(files);
  }

  async function togglePhotoSelection(photo: PhotoDto) {
    const nextSelected = !photo.selected;
    setError("");

    // Optimistic instant update (0 ms latency)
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
      // Roll back only if server update failed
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

  async function bulkSelectPhotos(selected: boolean) {
    const previousPhotos = photos;
    setPhotoBusy(true);
    setError("");

    // Optimistic instant update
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
      setPhotoBusy(false);
    }
  }

  // --- Team Management ---
  async function assignMember(e: FormEvent) {
    e.preventDefault();
    setAssigning(true);
    setError("");
    setSuccess("");
    setPendingInvite(null);
    setInviteCopied(false);

    try {
      const data = await apiFetch<{
        member: {
          id: string;
          name: string;
          email: string;
          isNewAccount?: boolean;
          invitePath?: string | null;
        };
      }>(`/api/events/${params.eventId}/members`, {
        method: "POST",
        body: JSON.stringify({ email: memberEmail }),
      });

      setMemberEmail("");
      setEvent((prev) =>
        prev
          ? {
              ...prev,
              members: [
                ...prev.members,
                {
                  id: data.member.id,
                  name: data.member.name,
                  email: data.member.email,
                },
              ],
            }
          : prev,
      );
      if (data.member.isNewAccount && data.member.invitePath) {
        setPendingInvite({
          email: data.member.email,
          invitePath: data.member.invitePath,
        });
        setSuccess(
          `Created photographer account for ${data.member.email} and assigned them to this event.`,
        );
      } else {
        setSuccess(`${data.member.email} assigned to this event.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to assign member.");
    } finally {
      setAssigning(false);
    }
  }

  async function removeMember(userId: string) {
    const previousMembers = event?.members ?? [];
    setError("");
    setSuccess("");
    setEvent((prev) =>
      prev
        ? { ...prev, members: prev.members.filter((m) => m.id !== userId) }
        : prev,
    );
    try {
      await apiFetch(`/api/events/${params.eventId}/members/${userId}`, {
        method: "DELETE",
      });
      setSuccess("Photographer removed from this event.");
    } catch (err) {
      setEvent((prev) =>
        prev ? { ...prev, members: previousMembers } : prev,
      );
      setError(err instanceof Error ? err.message : "Failed to remove member.");
    }
  }

  function getFullInviteUrl() {
    if (!pendingInvite) return "";
    if (typeof window !== "undefined") {
      return `${window.location.origin}${pendingInvite.invitePath}`;
    }
    return pendingInvite.invitePath;
  }

  async function copyInviteUrl() {
    const url = getFullInviteUrl();
    if (!url) return;
    const ok = await copyToClipboard(url);
    if (ok) {
      setInviteCopied(true);
      setError("");
      setSuccess(`Invite link copied for ${pendingInvite?.email ?? "photographer"}.`);
      setTimeout(() => setInviteCopied(false), 2500);
    }
  }

  async function generateAndCopyInvite(memberId: string) {
    setCopyingMemberId(memberId);
    setError("");
    try {
      const data = await apiFetch<{
        invite: { email: string; invitePath: string };
      }>(`/api/events/${params.eventId}/members/${memberId}/invite`, {
        method: "POST",
      });
      const fullUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}${data.invite.invitePath}`
          : data.invite.invitePath;
      setPendingInvite(data.invite);
      const ok = await copyToClipboard(fullUrl);
      if (ok) {
        setInviteCopied(true);
        setSuccess(`Invite link copied for ${data.invite.email}.`);
        setTimeout(() => setInviteCopied(false), 2500);
      } else {
        setSuccess(
          `Invite link ready for ${data.invite.email} — click Copy invite link below.`,
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate invite link.",
      );
    } finally {
      setCopyingMemberId(null);
    }
  }

  // --- One-Click Publish & Share ---
  function getPublicGalleryUrl() {
    const slug = gallery?.slug ?? event?.gallery?.slug;
    if (!slug) return "";
    if (typeof window !== "undefined") {
      return `${window.location.origin}/gallery/${slug}`;
    }
    return gallery?.shareUrl ?? event?.gallery?.shareUrl ?? "";
  }

  async function handleOneClickPublish(e: FormEvent) {
    e.preventDefault();
    setPublishBusy(true);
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
      setEvent((prev) =>
        prev
          ? {
              ...prev,
              galleryStatus: saved.gallery.published ? "published" : "draft",
              gallery: {
                slug: saved.gallery.slug,
                published: saved.gallery.published,
                shareUrl: saved.gallery.shareUrl,
              },
            }
          : prev,
      );
      setLastKnownPin(pin);
      setSuccess(
        wasPublished
          ? "Gallery PIN updated and synced with your latest selection."
          : "Gallery is now live! Copy the client message below to share link + PIN.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish gallery.");
    } finally {
      setPublishBusy(false);
    }
  }

  async function copyGalleryLink() {
    const url = getPublicGalleryUrl();
    if (!url) return;
    const ok = await copyToClipboard(url);
    if (ok) {
      setUrlCopied(true);
      setSuccess("Gallery link copied to clipboard.");
      setTimeout(() => setUrlCopied(false), 2000);
    }
  }

  async function copyClientShareMessage() {
    const url = getPublicGalleryUrl();
    if (!url || !event) return;

    const lines = [
      `Your photos from ${event.name} are ready to view!`,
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

  if (loading) return <PageLoader message="Loading event studio..." />;
  if (error && !event) return <ErrorState message={error} onRetry={loadWorkspace} />;
  if (!event) return null;

  const selectedCount = photos.filter((p) => p.selected).length;
  const isPublished = Boolean(gallery?.published ?? event.gallery?.published);
  const currentGalleryStatus = isPublished
    ? "published"
    : gallery
      ? "draft"
      : "none";

  const visiblePhotos = photos.filter((photo) => {
    if (filter === "selected") return photo.selected;
    if (filter === "unselected") return !photo.selected;
    return true;
  });

  const tabs: {
    id: StudioTab;
    step: string;
    label: string;
    meta: string;
    icon: typeof Images;
    done: boolean;
  }[] = [
    {
      id: "photos",
      step: "01",
      label: "Photos & Upload",
      meta:
        photos.length === 0
          ? "Add photos"
          : `${selectedCount}/${photos.length} selected`,
      icon: Images,
      done: selectedCount > 0,
    },
    {
      id: "team",
      step: "02",
      label: "Team",
      meta:
        event.members.length === 0
          ? "Optional"
          : `${event.members.length} assigned`,
      icon: Users,
      done: event.members.length > 0,
    },
    {
      id: "publish",
      step: "03",
      label: "Publish & Share",
      meta: isPublished
        ? "Live"
        : selectedCount > 0
          ? "Ready"
          : "Select photos",
      icon: Send,
      done: isPublished,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div>
        <Link
          href="/admin/events"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition-colors hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to events
        </Link>

        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
                {event.name}
              </h1>
              <Badge
                variant={
                  currentGalleryStatus === "published"
                    ? "success"
                    : currentGalleryStatus === "draft"
                      ? "warning"
                      : "muted"
                }
              >
                {formatGalleryStatus(currentGalleryStatus)}
              </Badge>
            </div>
            <p className="mt-2 text-sm text-stone-500">
              {photos.length} uploaded · {selectedCount} curated for delivery ·{" "}
              {event.members.length}{" "}
              {event.members.length === 1 ? "photographer" : "photographers"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isPublished ? (
              <>
                <Button asChild variant="outline" size="sm">
                  <a href={getPublicGalleryUrl()} target="_blank" rel="noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Preview gallery
                  </a>
                </Button>
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() => setActiveTab("publish")}
                >
                  <MessageSquareShare className="h-3.5 w-3.5" />
                  Share with client
                </Button>
              </>
            ) : selectedCount > 0 && activeTab !== "publish" ? (
              <Button size="sm" onClick={() => setActiveTab("publish")}>
                Publish gallery ({selectedCount})
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* 3-Step Studio Tabs */}
      <div
        className="grid gap-2 rounded-2xl border border-stone-200/90 bg-white p-1.5 sm:grid-cols-3"
        role="tablist"
        aria-label="Event workspace steps"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition-all cursor-pointer",
                isActive
                  ? "bg-stone-900 text-stone-50 shadow-xs"
                  : "text-stone-600 hover:bg-stone-100/80 hover:text-stone-900",
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-semibold",
                    isActive
                      ? "bg-white/15 text-[#e4c392]"
                      : tab.done
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                        : "bg-stone-100 text-stone-500",
                  )}
                >
                  {tab.done && !isActive ? <Check className="h-3.5 w-3.5" /> : tab.step}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{tab.label}</p>
                  <p
                    className={cn(
                      "truncate text-[11px]",
                      isActive ? "text-stone-300" : "text-stone-400",
                    )}
                  >
                    {tab.meta}
                  </p>
                </div>
              </div>
              <tab.icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-[#e4c392]" : "text-stone-400",
                )}
              />
            </button>
          );
        })}
      </div>

      {success ? <AlertBanner variant="success" message={success} /> : null}
      {error ? <AlertBanner variant="error" message={error} /> : null}

      {/* TAB 1: PHOTOS & UPLOAD */}
      {activeTab === "photos" ? (
        <div className="space-y-6">
          {/* Direct Admin Upload Zone */}
          <label
            onDragOver={(e) => {
              e.preventDefault();
              if (!uploading) setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-4 rounded-2xl border-2 border-dashed transition-all",
              photos.length === 0
                ? "flex-col justify-center px-6 py-12 text-center"
                : "flex-col px-5 py-4 sm:flex-row",
              dragActive
                ? "border-[#9a6e3d] bg-[#f7efe4]/70"
                : "border-stone-300/90 bg-white hover:border-stone-400 hover:bg-stone-50/80",
              uploading && "pointer-events-none opacity-80",
            )}
          >
            <div
              className={cn(
                "flex items-center gap-3.5",
                photos.length === 0 && "flex-col",
              )}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e5d4be] bg-[#f7efe4] text-[#8b6133]">
                {uploading ? (
                  <Spinner className="h-5 w-5 border-[#e5d4be] border-t-[#8b6133]" />
                ) : (
                  <CloudUpload className="h-5 w-5" />
                )}
              </div>
              <div className={photos.length === 0 ? "text-center" : "text-left"}>
                <p className="text-sm font-semibold text-stone-900">
                  {uploading
                    ? uploadProgress || "Uploading..."
                    : photos.length === 0
                      ? "Drop event photos here or click to upload"
                      : "Upload more photos directly"}
                </p>
                <p className="mt-0.5 text-xs text-stone-500">
                  JPEG, PNG, or WEBP up to 10MB · Admin uploads are auto-selected for delivery
                </p>
              </div>
            </div>

            {photos.length > 0 ? (
              <span className="inline-flex shrink-0 items-center rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-medium text-stone-800">
                Browse files
              </span>
            ) : null}

            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              multiple
              className="sr-only"
              disabled={uploading}
              onChange={handleFileInput}
            />
          </label>

          {photos.length === 0 ? (
            <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-stone-50/70 px-5 py-4 text-sm sm:flex-row">
              <p className="text-stone-600">
                Working with a photography team? Invite photographers so they can upload directly here.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab("team")}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Invite photographers
              </Button>
            </div>
          ) : (
            <>
              {/* Curation Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-4">
                <div className="inline-flex rounded-xl border border-stone-200/80 bg-white p-1">
                  {(
                    [
                      { id: "all", label: `All (${photos.length})` },
                      { id: "selected", label: `Selected (${selectedCount})` },
                      {
                        id: "unselected",
                        label: `Unselected (${photos.length - selectedCount})`,
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilter(item.id)}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        filter === item.id
                          ? "bg-stone-900 text-stone-50"
                          : "text-stone-600 hover:text-stone-900",
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={photoBusy}
                    onClick={() => bulkSelectPhotos(true)}
                  >
                    Select all
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={photoBusy || selectedCount === 0}
                    onClick={() => bulkSelectPhotos(false)}
                  >
                    Clear
                  </Button>
                  {selectedCount > 0 ? (
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={() => setActiveTab("publish")}
                    >
                      {isPublished ? "Share gallery" : `Publish (${selectedCount})`}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              </div>

              {/* Contact Sheet Grid */}
              {visiblePhotos.length === 0 ? (
                <EmptyState
                  title={`No ${filter} photos`}
                  description="Switch the filter above to see your other uploaded frames."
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
                            onClick={() => togglePhotoSelection(photo)}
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
                          <Badge
                            variant={photo.selected ? "default" : "muted"}
                            className="shrink-0"
                          >
                            {photo.selected ? "Selected" : "Hold"}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      ) : null}

      {/* TAB 2: TEAM */}
      {activeTab === "team" ? (
        <Card className="mx-auto max-w-2xl">
          <CardHeader>
            <CardTitle className="font-serif text-xl font-semibold">
              Event photographers
            </CardTitle>
            <CardDescription>
              Add any photographer by email. Existing photographers get access immediately;
              new emails get a single-use invite link to set a password and start uploading.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={assignMember} className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1 space-y-2">
                <Label htmlFor="member-email">Photographer email</Label>
                <Input
                  id="member-email"
                  type="email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="photographer@example.com"
                  required
                />
              </div>
              <Button type="submit" className="sm:self-end" disabled={assigning}>
                <UserPlus className="h-4 w-4" />
                {assigning ? "Adding..." : "Add & assign"}
              </Button>
            </form>

            {pendingInvite ? (
              <div className="rounded-xl border border-[#e5d4be] bg-[#faf4ec] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#7c562c]">
                    <Link2 className="h-3.5 w-3.5" />
                    Single-use invite link ready
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingInvite(null)}
                    className="text-stone-400 hover:text-stone-700 cursor-pointer"
                    aria-label="Dismiss invite link"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-stone-600">
                  Send this link to{" "}
                  <strong className="text-stone-900">{pendingInvite.email}</strong> via
                  WhatsApp, text, or email.
                </p>
                <input
                  type="text"
                  readOnly
                  value={getFullInviteUrl()}
                  onFocus={(e) => e.currentTarget.select()}
                  aria-label="Single-use invite link"
                  className="mt-2.5 w-full rounded-lg border border-[#e5d4be]/80 bg-white px-3 py-2 font-mono text-[11px] text-stone-700 focus:border-[#9a6e3d] focus:outline-none"
                />
                <div className="mt-3">
                  <Button size="sm" variant="accent" onClick={copyInviteUrl}>
                    {inviteCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied invite link
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy invite link
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : null}

            {event.members.length === 0 ? (
              <EmptyState
                title="No photographers assigned"
                description="You can upload photos yourself on the Photos tab, or invite photographers by email above."
                icon={<Users className="h-5 w-5" />}
              />
            ) : (
              <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200/80 bg-stone-50/40">
                {event.members.map((member) => (
                  <li
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f5ede2] text-xs font-semibold text-[#7c562c]">
                        {member.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-stone-900">
                          {member.name}
                        </p>
                        <p className="truncate text-xs text-stone-500">{member.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={copyingMemberId === member.id}
                        onClick={() => generateAndCopyInvite(member.id)}
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        {copyingMemberId === member.id ? "Copying..." : "Invite link"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeMember(member.id)}
                        className="text-stone-500 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* TAB 3: PUBLISH & SHARE */}
      {activeTab === "publish" ? (
        <div className="mx-auto max-w-2xl space-y-6">
          {selectedCount === 0 && !isPublished ? (
            <EmptyState
              title="Select photos before publishing"
              description="Upload or select at least one photo on the Photos tab, then come back here to publish in one click."
              icon={<Images className="h-5 w-5" />}
              action={
                <Button onClick={() => setActiveTab("photos")}>
                  Go to Photos &amp; Upload
                  <ArrowRight className="h-4 w-4" />
                </Button>
              }
            />
          ) : isPublished ? (
            <>
              {/* Live Client Share Card */}
              <Card className="overflow-hidden border-emerald-200/80">
                <div className="border-b border-emerald-200/60 bg-emerald-50/70 px-6 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-800">
                      <span className="h-2 w-2 rounded-full bg-emerald-600" />
                      Client gallery is live
                    </div>
                    <Badge variant="default">
                      {selectedCount} curated{" "}
                      {selectedCount === 1 ? "photo" : "photos"}
                    </Badge>
                  </div>
                </div>

                <CardContent className="space-y-5 p-6">
                  <div className="space-y-2">
                    <Label htmlFor="share-url">Shareable client link</Label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        id="share-url"
                        type="text"
                        readOnly
                        value={getPublicGalleryUrl()}
                        onFocus={(e) => e.currentTarget.select()}
                        className="flex-1 rounded-lg border border-stone-200 bg-[#faf8f5] px-3.5 py-2 font-mono text-xs text-stone-800 focus:border-stone-400 focus:outline-none"
                      />
                      <Button variant="outline" size="sm" onClick={copyGalleryLink}>
                        {urlCopied ? (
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
                  </div>

                  {lastKnownPin ? (
                    <div className="flex items-center justify-between rounded-xl border border-[#e5d4be] bg-[#faf4ec] px-4 py-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7c562c]">
                          Active Client PIN
                        </p>
                        <p className="mt-0.5 font-mono text-xl font-semibold tracking-[0.3em] text-stone-950">
                          {lastKnownPin}
                        </p>
                      </div>
                      <Badge variant="default">Ready to share</Badge>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <Button variant="accent" onClick={copyClientShareMessage}>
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
                      <a
                        href={getPublicGalleryUrl()}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Open client view
                      </a>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Rotate / Update PIN Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 font-serif text-lg font-semibold">
                    <KeyRound className="h-4 w-4 text-[#9a6e3d]" />
                    Change gallery PIN
                  </CardTitle>
                  <CardDescription>
                    Set a new 6-digit PIN anytime without changing your client&apos;s URL.
                    New photo selections sync automatically.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form
                    onSubmit={handleOneClickPublish}
                    className="flex flex-col gap-3 sm:flex-row sm:items-end"
                  >
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="rotate-pin">New 6-digit PIN</Label>
                        <button
                          type="button"
                          onClick={() => setPin(generateSixDigitPin())}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#8b6133] hover:underline cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Generate
                        </button>
                      </div>
                      <Input
                        id="rotate-pin"
                        inputMode="numeric"
                        pattern="\d{6}"
                        maxLength={6}
                        value={pin}
                        onChange={(e) =>
                          setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                        className="font-mono text-base tracking-[0.3em]"
                        required
                      />
                    </div>
                    <Button
                      type="submit"
                      variant="outline"
                      disabled={publishBusy || pin.length !== 6}
                    >
                      {publishBusy ? "Updating..." : "Update PIN"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </>
          ) : (
            /* One-Click Publish Card */
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="font-serif text-2xl font-semibold">
                      Publish client gallery
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Review or customize the 6-digit access PIN below, then publish in one
                      click.
                    </CardDescription>
                  </div>
                  <Badge variant="default">
                    {selectedCount} {selectedCount === 1 ? "photo" : "photos"} ready
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleOneClickPublish} className="space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="publish-pin">Client 6-digit PIN</Label>
                      <button
                        type="button"
                        onClick={() => setPin(generateSixDigitPin())}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#8b6133] hover:underline cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Generate different PIN
                      </button>
                    </div>
                    <Input
                      id="publish-pin"
                      inputMode="numeric"
                      pattern="\d{6}"
                      maxLength={6}
                      value={pin}
                      onChange={(e) =>
                        setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      className="h-12 font-mono text-xl tracking-[0.35em]"
                      required
                    />
                    <p className="text-xs text-stone-500">
                      PINs are stored securely with bcrypt. You&apos;ll get a ready-to-send
                      client message with both the link and PIN immediately after publishing.
                    </p>
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={publishBusy || pin.length !== 6}
                  >
                    {publishBusy ? (
                      <>
                        <Spinner className="h-4 w-4 border-stone-500 border-t-white" />
                        Publishing gallery...
                      </>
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
          )}
        </div>
      ) : null}

      {/* Full-Resolution Photo Inspection Lightbox */}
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
            <div>
              <p className="text-sm font-medium">{previewPhoto.filename}</p>
              <p className="text-xs text-stone-400">
                Uploaded by {previewPhoto.uploadedBy.name} ·{" "}
                {formatBytes(previewPhoto.fileSize)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={previewPhoto.selected ? "secondary" : "accent"}
                onClick={() => togglePhotoSelection(previewPhoto)}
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

export default function AdminEventDetailPage() {
  return (
    <Suspense fallback={<PageLoader message="Loading event studio..." />}>
      <EventStudioInner />
    </Suspense>
  );
}
