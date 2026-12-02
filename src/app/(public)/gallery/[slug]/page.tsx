"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  Images,
  Lock,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertBanner, EmptyState, ErrorState, PageLoader, Spinner } from "@/components/ui/states";
import { apiFetch } from "@/lib/api/client";
import type { PublicGalleryDto, PublicPhotoDto } from "@/types";

export default function PublicGalleryPage() {
  const params = useParams<{ slug: string }>();
  const [gallery, setGallery] = useState<PublicGalleryDto | null>(null);
  const [photos, setPhotos] = useState<PublicPhotoDto[]>([]);
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch<{ gallery: PublicGalleryDto }>(
        `/api/gallery/${params.slug}`,
      );
      setGallery(data.gallery);

      if (data.gallery.verified) {
        const photoData = await apiFetch<{ photos: PublicPhotoDto[] }>(
          `/api/gallery/${params.slug}/photos`,
        );
        setPhotos(photoData.photos);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gallery unavailable.");
      setGallery(null);
    } finally {
      setLoading(false);
    }
  }, [params.slug]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await apiFetch<{ gallery: PublicGalleryDto }>(
          `/api/gallery/${params.slug}`,
        );
        if (!active) return;
        setGallery(data.gallery);

        if (data.gallery.verified) {
          const photoData = await apiFetch<{ photos: PublicPhotoDto[] }>(
            `/api/gallery/${params.slug}/photos`,
          );
          if (!active) return;
          setPhotos(photoData.photos);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gallery unavailable.");
        setGallery(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.slug]);

  useEffect(() => {
    if (lightboxIndex === null) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % photos.length,
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length,
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, photos.length]);

  async function verifyPin(e: FormEvent) {
    e.preventDefault();
    setVerifying(true);
    setError("");
    try {
      const data = await apiFetch<{ gallery: PublicGalleryDto }>(
        `/api/gallery/${params.slug}/verify`,
        {
          method: "POST",
          body: JSON.stringify({ pin }),
        },
      );
      setGallery(data.gallery);
      const photoData = await apiFetch<{ photos: PublicPhotoDto[] }>(
        `/api/gallery/${params.slug}/photos`,
      );
      setPhotos(photoData.photos);
      setPin("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid PIN.");
      setPhotos([]);
    } finally {
      setVerifying(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#131211]">
        <PageLoader message="Preparing gallery..." dark />
      </div>
    );
  }

  if (!gallery) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#131211] px-4 text-stone-100">
        <ErrorState
          title="Gallery unavailable"
          message={error || "This gallery link is unavailable or has not been published."}
          onRetry={loadGallery}
          dark
        />
        <Link
          href="/"
          className="mt-6 text-xs uppercase tracking-[0.14em] text-stone-400 transition-colors hover:text-stone-200"
        >
          Return to FrameVault
        </Link>
      </div>
    );
  }

  if (!gallery.verified) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#131211] px-4 py-12 text-stone-100">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(212,175,122,0.14),_transparent_55%)]"
          aria-hidden="true"
        />

        <div className="relative w-full max-w-md">
          <div className="mb-8 flex justify-center">
            <Link href="/" className="transition-opacity hover:opacity-85">
              <BrandMark dark />
            </Link>
          </div>

          <div className="rounded-3xl border border-stone-200/90 bg-[#faf8f5] p-8 text-stone-900 shadow-2xl">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e5d4be] bg-[#f7efe4] text-[#8b6133]">
                <Lock className="h-5 w-5" />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9a6e3d]">
                Private Client Gallery
              </p>
              <h1 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-stone-950 sm:text-3xl">
                {gallery.title}
              </h1>
              <p className="mt-2 text-sm text-stone-500">
                Enter your 6-digit gallery PIN to unlock this collection.
              </p>
            </div>

            <form onSubmit={verifyPin} className="mt-7 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pin" className="block text-center">
                  6-Digit Gallery PIN
                </Label>
                <Input
                  id="pin"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  autoFocus
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="• • • • • •"
                  className="h-13 text-center font-mono text-2xl tracking-[0.45em] placeholder:tracking-[0.25em]"
                  required
                />
              </div>

              {error ? <AlertBanner variant="error" message={error} /> : null}

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={verifying || pin.length !== 6}
              >
                {verifying ? (
                  <>
                    <Spinner className="h-4 w-4 border-stone-500 border-t-white" />
                    Verifying PIN...
                  </>
                ) : (
                  "Unlock gallery"
                )}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-stone-500">
            Delivered privately via FrameVault
          </p>
        </div>
      </div>
    );
  }

  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;

  return (
    <div className="min-h-screen bg-[#131211] text-stone-100">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#131211]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="transition-opacity hover:opacity-85">
            <BrandMark dark />
          </Link>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-stone-300">
            {photos.length} curated {photos.length === 1 ? "frame" : "frames"}
          </span>
        </div>
      </header>

      <section className="border-b border-white/10 bg-[radial-gradient(ellipse_at_top,_rgba(212,175,122,0.1),_transparent_65%)]">
        <div className="mx-auto max-w-7xl px-4 py-14 text-center sm:px-6 sm:py-16 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d4af7a]">
            Client Collection
          </p>
          <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            {gallery.title}
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-stone-400">
            Select any photograph to inspect full resolution or step through the
            collection using your arrow keys.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        {photos.length === 0 ? (
          <EmptyState
            title="No photos in this gallery yet"
            description="Your photographer has not published any curated selections to this gallery."
            icon={<Images className="h-5 w-5" />}
            dark
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo, index) => (
              <button
                key={photo.id}
                type="button"
                className="group relative overflow-hidden rounded-xl border border-white/10 bg-stone-900 text-left transition-all hover:border-[#d4af7a]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af7a] cursor-pointer"
                onClick={() => setLightboxIndex(index)}
              >
                <Image
                  src={photo.thumbnailUrl}
                  alt={photo.filename}
                  width={800}
                  height={600}
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between text-xs text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <span className="truncate pr-2 font-medium">{photo.filename}</span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/50 backdrop-blur-xs">
                    <Expand className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-white/10 py-8 text-center text-xs text-stone-500">
        Curated and delivered via{" "}
        <span className="font-serif text-sm text-stone-300">FrameVault</span>
      </footer>

      {activePhoto && lightboxIndex !== null ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/95 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.filename}
          onClick={() => setLightboxIndex(null)}
        >
          {/* Top bar */}
          <div
            className="flex items-center justify-between border-b border-white/10 px-4 py-3.5 sm:px-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-stone-100">
                {activePhoto.filename}
              </p>
              <p className="font-mono text-xs text-stone-400">
                {lightboxIndex + 1} / {photos.length}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={activePhoto.storageUrl}
                target="_blank"
                rel="noreferrer"
                download={activePhoto.filename}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
              >
                <Download className="h-3.5 w-3.5" />
                Original
              </a>
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close lightbox"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center image with prev/next controls */}
          <div className="relative flex flex-1 items-center justify-center p-4 sm:p-10">
            {photos.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((lightboxIndex - 1 + photos.length) % photos.length);
                  }}
                  className="absolute left-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white transition-colors hover:bg-black/80 sm:left-6 cursor-pointer"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((lightboxIndex + 1) % photos.length);
                  }}
                  className="absolute right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white transition-colors hover:bg-black/80 sm:right-6 cursor-pointer"
                  aria-label="Next photo"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            ) : null}

            <div onClick={(e) => e.stopPropagation()} className="max-h-full max-w-full">
              <Image
                src={activePhoto.storageUrl}
                alt={activePhoto.filename}
                width={1800}
                height={1200}
                className="max-h-[82vh] w-auto max-w-full rounded-lg object-contain shadow-2xl"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
