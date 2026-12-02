import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { Errors } from "@/lib/api/errors";
import { hashPassword } from "@/lib/auth/password";
import { createTeamInviteToken } from "@/lib/auth/invite";
import { getPublicAppUrl } from "@/lib/env";
import type { EventSummary } from "@/types";
import { Role } from "@/generated/prisma/client";

function deriveDisplayName(email: string, providedName?: string): string {
  if (providedName?.trim()) return providedName.trim();
  const local = email.split("@")[0] ?? "Photographer";
  const cleaned = local
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "Photographer";
  return cleaned
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function galleryStatus(gallery: { published: boolean } | null): EventSummary["galleryStatus"] {
  if (!gallery) return "none";
  return gallery.published ? "published" : "draft";
}

async function buildEventSummary(event: {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  _count: { photos: number };
  photos: { selected: boolean }[];
  gallery: { published: boolean } | null;
}): Promise<EventSummary> {
  return {
    id: event.id,
    name: event.name,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
    photoCount: event._count.photos,
    selectedCount: event.photos.filter((p) => p.selected).length,
    galleryStatus: galleryStatus(event.gallery),
  };
}

export async function listEventsForUser(userId: string, role: Role): Promise<EventSummary[]> {
  if (role === Role.ADMIN) {
    const events = await prisma.event.findMany({
      where: { adminId: userId },
      include: {
        photos: { where: { selected: true }, select: { selected: true } },
        gallery: { select: { published: true } },
        _count: { select: { photos: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return Promise.all(events.map(buildEventSummary));
  }

  const memberships = await prisma.eventMember.findMany({
    where: { userId },
    include: {
      event: {
        include: {
          photos: { where: { selected: true }, select: { selected: true } },
          gallery: { select: { published: true } },
          _count: { select: { photos: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return Promise.all(memberships.map((m) => buildEventSummary(m.event)));
}

export async function createEvent(adminId: string, name: string) {
  return prisma.event.create({
    data: { name, adminId },
  });
}

export async function getEventDetail(eventId: string, userId: string, role: Role) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      admin: { select: { id: true, name: true, email: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
        },
      },
      photos: { select: { id: true, selected: true } },
      gallery: true,
    },
  });

  if (!event) throw Errors.notFound();

  if (role === Role.ADMIN && event.adminId !== userId) {
    throw Errors.forbidden();
  }

  if (role === Role.TEAM_MEMBER) {
    const assigned = event.members.some((m) => m.userId === userId);
    if (!assigned) throw Errors.forbidden();
  }

  return {
    id: event.id,
    name: event.name,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
    admin: event.admin,
    members: event.members.map((m) => m.user),
    photoCount: event.photos.length,
    selectedCount: event.photos.filter((p) => p.selected).length,
    galleryStatus: galleryStatus(event.gallery),
    gallery: event.gallery
      ? {
          id: event.gallery.id,
          slug: event.gallery.slug,
          published: event.gallery.published,
          publishedAt: event.gallery.publishedAt?.toISOString() ?? null,
          shareUrl: `${getPublicAppUrl()}/gallery/${event.gallery.slug}`,
        }
      : null,
  };
}

export async function assignTeamMember(
  eventId: string,
  adminId: string,
  email: string,
  name?: string,
) {
  const [event, existingUser] = await Promise.all([
    prisma.event.findFirst({
      where: { id: eventId, adminId },
      select: { id: true },
    }),
    prisma.user.findUnique({ where: { email } }),
  ]);

  if (!event) {
    throw Errors.forbidden();
  }

  let user = existingUser;
  let isNewAccount = false;

  if (!user) {
    const initialPasswordHash = await hashPassword(
      crypto.randomBytes(24).toString("hex"),
    );
    user = await prisma.user.create({
      data: {
        name: deriveDisplayName(email, name),
        email,
        passwordHash: initialPasswordHash,
        role: Role.TEAM_MEMBER,
      },
    });
    isNewAccount = true;
  } else if (user.role !== Role.TEAM_MEMBER) {
    throw Errors.badRequest(
      "That email belongs to a studio admin account and cannot be assigned as a photographer.",
    );
  }

  const existing = await prisma.eventMember.findUnique({
    where: { eventId_userId: { eventId, userId: user.id } },
  });
  if (existing) {
    throw Errors.conflict("This photographer is already assigned to the event.");
  }

  await prisma.eventMember.create({
    data: { eventId, userId: user.id },
  });

  let invitePath: string | null = null;
  if (isNewAccount) {
    const token = await createTeamInviteToken({
      userId: user.id,
      email: user.email,
      eventId,
      ph: user.passwordHash.slice(-16),
    });
    invitePath = `/invite/${token}`;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isNewAccount,
    invitePath,
  };
}

export async function removeTeamMember(
  eventId: string,
  adminId: string,
  userId: string,
) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.adminId !== adminId) throw Errors.forbidden();

  const membership = await prisma.eventMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
  });
  if (!membership) throw Errors.notFound();

  await prisma.eventMember.delete({
    where: { eventId_userId: { eventId, userId } },
  });
}

export async function generateMemberInvitePath(
  eventId: string,
  adminId: string,
  userId: string,
) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.adminId !== adminId) throw Errors.forbidden();

  const membership = await prisma.eventMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
    include: {
      user: { select: { id: true, email: true, passwordHash: true, role: true } },
    },
  });
  if (!membership || membership.user.role !== Role.TEAM_MEMBER) {
    throw Errors.notFound("Assigned photographer not found.");
  }

  const token = await createTeamInviteToken({
    userId: membership.user.id,
    email: membership.user.email,
    eventId,
    ph: membership.user.passwordHash.slice(-16),
  });

  return {
    email: membership.user.email,
    invitePath: `/invite/${token}`,
  };
}

export async function getAdminDashboardStats(adminId: string) {
  const events = await prisma.event.findMany({
    where: { adminId },
    select: {
      id: true,
      name: true,
      createdAt: true,
      gallery: { select: { published: true } },
      _count: { select: { photos: true } },
    },
  });

  const totalEvents = events.length;
  const totalPhotos = events.reduce((sum, e) => sum + e._count.photos, 0);
  const publishedGalleries = events.filter((e) => e.gallery?.published).length;

  const recentEvents = events
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 5)
    .map((e) => ({
      id: e.id,
      name: e.name,
      createdAt: e.createdAt.toISOString(),
      photoCount: e._count.photos,
      galleryStatus: galleryStatus(e.gallery),
    }));

  return { totalEvents, totalPhotos, publishedGalleries, recentEvents };
}
