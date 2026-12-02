import { prisma } from "@/lib/db/prisma";
import { Errors } from "@/lib/api/errors";
import { hashPin, verifyPin } from "@/lib/auth/password";
import { getPublicAppUrl } from "@/lib/env";
import { createGallerySlug } from "@/lib/gallery/slug";
import {
  createGalleryAccessToken,
  setGalleryAccessCookie,
  getGallerySessionFromRequest,
} from "@/lib/gallery/session";
import {
  checkPinRateLimit,
  resetPinRateLimit,
} from "@/lib/gallery/rate-limit";
import { thumbnailUrl } from "@/lib/cloudinary";
import type { GalleryDto, PublicGalleryDto, PublicPhotoDto } from "@/types";

function toGalleryDto(
  gallery: {
    id: string;
    eventId: string;
    slug: string;
    published: boolean;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    photos: unknown[];
  },
  selectedPhotoCount: number,
): GalleryDto {
  return {
    id: gallery.id,
    eventId: gallery.eventId,
    slug: gallery.slug,
    published: gallery.published,
    publishedAt: gallery.publishedAt?.toISOString() ?? null,
    createdAt: gallery.createdAt.toISOString(),
    updatedAt: gallery.updatedAt.toISOString(),
    selectedPhotoCount,
    shareUrl: `${getPublicAppUrl()}/gallery/${gallery.slug}`,
  };
}

/** Mirror event photos marked selected into the gallery snapshot (public URL uses this list). */
export async function syncGalleryPhotosForEvent(eventId: string) {
  const gallery = await prisma.gallery.findUnique({ where: { eventId } });
  if (!gallery) return;

  const selectedPhotos = await prisma.photo.findMany({
    where: { eventId, selected: true },
    select: { id: true },
  });

  await prisma.$transaction([
    prisma.galleryPhoto.deleteMany({ where: { galleryId: gallery.id } }),
    ...(selectedPhotos.length > 0
      ? [
          prisma.galleryPhoto.createMany({
            data: selectedPhotos.map((photo) => ({
              galleryId: gallery.id,
              photoId: photo.id,
            })),
          }),
        ]
      : []),
  ]);
}

export async function getGalleryForAdmin(eventId: string, adminId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      gallery: {
        include: {
          photos: {
            include: { photo: true },
          },
        },
      },
      photos: { where: { selected: true } },
    },
  });

  if (!event || event.adminId !== adminId) throw Errors.forbidden();

  if (!event.gallery) {
    return {
      gallery: null,
      selectedPhotos: event.photos.map((p) => p.id),
    };
  }

  return {
    gallery: toGalleryDto(event.gallery, event.photos.length),
    selectedPhotos: event.gallery.photos.map((gp) => gp.photoId),
  };
}

export async function createOrUpdateGallery(
  eventId: string,
  adminId: string,
  input: { pin?: string; photoIds?: string[]; publish?: boolean },
) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      gallery: true,
      photos: { where: { selected: true }, select: { id: true } },
    },
  });
  if (!event || event.adminId !== adminId) throw Errors.forbidden();

  let pinHash = event.gallery?.pinHash;
  if (input.pin) {
    pinHash = await hashPin(input.pin);
  } else if (!pinHash) {
    throw Errors.validation("A 6-digit PIN is required.");
  }

  const targetPhotoIds = input.photoIds ?? event.photos.map((p) => p.id);
  if (input.photoIds) {
    const selectedSet = new Set(event.photos.map((p) => p.id));
    const allValid = input.photoIds.every((id) => selectedSet.has(id));
    if (!allValid) {
      throw Errors.badRequest(
        "Gallery can only include selected photos from this event.",
      );
    }
  }

  if (input.publish && targetPhotoIds.length === 0) {
    throw Errors.badRequest("Select at least one photo before publishing.");
  }

  const shouldPublish = Boolean(input.publish || event.gallery?.published);
  const publishedAt =
    shouldPublish ? (event.gallery?.publishedAt ?? new Date()) : null;

  let gallery = event.gallery;
  if (!gallery) {
    gallery = await prisma.gallery.create({
      data: {
        eventId,
        slug: createGallerySlug(),
        pinHash: pinHash!,
        published: shouldPublish,
        publishedAt,
      },
    });
  } else if (input.pin || (input.publish && !gallery.published)) {
    gallery = await prisma.gallery.update({
      where: { id: gallery.id },
      data: {
        ...(input.pin ? { pinHash } : {}),
        ...(input.publish && !gallery.published
          ? { published: true, publishedAt }
          : {}),
      },
    });
  }

  await prisma.$transaction([
    prisma.galleryPhoto.deleteMany({ where: { galleryId: gallery.id } }),
    ...(targetPhotoIds.length > 0
      ? [
          prisma.galleryPhoto.createMany({
            data: targetPhotoIds.map((photoId) => ({
              galleryId: gallery.id,
              photoId,
            })),
          }),
        ]
      : []),
  ]);

  return toGalleryDto(
    { ...gallery, photos: targetPhotoIds },
    targetPhotoIds.length,
  );
}

export async function publishGallery(eventId: string, adminId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      gallery: {
        include: { photos: true },
      },
      photos: { where: { selected: true } },
    },
  });

  if (!event || event.adminId !== adminId) throw Errors.forbidden();
  if (!event.gallery) throw Errors.badRequest("Create a gallery before publishing.");
  if (!event.gallery.pinHash) throw Errors.badRequest("Gallery PIN is required.");
  if (event.photos.length === 0) {
    throw Errors.badRequest("Select at least one photo before publishing.");
  }

  await syncGalleryPhotosForEvent(eventId);

  const gallery = await prisma.gallery.update({
    where: { id: event.gallery.id },
    data: {
      published: true,
      publishedAt: new Date(),
    },
    include: { photos: true },
  });

  return toGalleryDto(gallery, gallery.photos.length);
}

export async function getPublicGalleryMeta(
  slug: string,
  request: Request,
): Promise<PublicGalleryDto> {
  return getPublicGalleryMetaFromRequest(slug, request);
}

export async function verifyGalleryPin(
  slug: string,
  pin: string,
  clientKey: string,
) {
  const rateLimitKey = `${clientKey}:${slug}`;
  if (!checkPinRateLimit(rateLimitKey)) {
    throw Errors.tooManyRequests();
  }

  const gallery = await prisma.gallery.findUnique({
    where: { slug },
    include: { event: { select: { name: true } } },
  });
  if (!gallery || !gallery.published) {
    throw Errors.notFound();
  }

  const valid = await verifyPin(pin, gallery.pinHash);
  if (!valid) {
    throw Errors.unauthorized("Invalid PIN.");
  }

  resetPinRateLimit(rateLimitKey);

  const token = await createGalleryAccessToken({
    galleryId: gallery.id,
    slug: gallery.slug,
  });
  await setGalleryAccessCookie(token);

  return {
    slug: gallery.slug,
    title: gallery.event?.name ?? "Gallery",
    published: gallery.published,
    verified: true,
  };
}

export async function getPublicGalleryPhotos(
  slug: string,
  request: Request,
): Promise<PublicPhotoDto[]> {
  const gallery = await prisma.gallery.findUnique({ where: { slug } });
  if (!gallery || !gallery.published) {
    throw Errors.notFound();
  }

  const session = await getGallerySessionFromRequest(request);
  if (!session || session.slug !== slug || session.galleryId !== gallery.id) {
    throw Errors.unauthorized("Gallery access required.");
  }

  const galleryPhotos = await prisma.galleryPhoto.findMany({
    where: { galleryId: gallery.id },
    include: { photo: true },
    orderBy: { createdAt: "asc" },
  });

  return galleryPhotos.map((gp) => ({
    id: gp.photo.id,
    filename: gp.photo.filename,
    storageUrl: gp.photo.storageUrl,
    thumbnailUrl: thumbnailUrl(gp.photo.storageUrl, 800),
    createdAt: gp.photo.createdAt.toISOString(),
  }));
}

export async function getPublicGalleryMetaFromRequest(
  slug: string,
  request: Request,
): Promise<PublicGalleryDto> {
  const gallery = await prisma.gallery.findUnique({
    where: { slug },
    include: { event: true },
  });

  if (!gallery || !gallery.published) {
    throw Errors.notFound();
  }

  const session = await getGallerySessionFromRequest(request);
  const verified =
    !!session &&
    session.slug === slug &&
    session.galleryId === gallery.id;

  return {
    slug: gallery.slug,
    title: gallery.event.name,
    published: gallery.published,
    verified,
  };
}
