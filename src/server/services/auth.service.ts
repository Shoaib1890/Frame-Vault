import { prisma } from "@/lib/db/prisma";
import { Errors } from "@/lib/api/errors";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { verifyTeamInviteToken } from "@/lib/auth/invite";
import {
  createSessionToken,
  setSessionCookie,
  clearSessionCookie,
} from "@/lib/auth/session";
import type { SafeUser } from "@/types";
import { Role } from "@/generated/prisma/client";

function toSafeUser(user: {
  id: string;
  name: string;
  email: string;
  role: Role;
}): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function registerAdmin(input: {
  name: string;
  email: string;
  password: string;
  role?: Role;
}): Promise<SafeUser> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw Errors.conflict("An account with this email already exists.");
  }

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role ?? Role.ADMIN,
    },
  });

  const token = await createSessionToken({
    userId: user.id,
    role: user.role,
    name: user.name,
  });
  await setSessionCookie(token);
  return toSafeUser(user);
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<SafeUser> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw Errors.unauthorized("Invalid email or password.");
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw Errors.unauthorized("Invalid email or password.");
  }

  const token = await createSessionToken({
    userId: user.id,
    role: user.role,
    name: user.name,
  });
  await setSessionCookie(token);
  return toSafeUser(user);
}

export async function logoutUser() {
  await clearSessionCookie();
}

export async function getCurrentUser(userId: string): Promise<SafeUser | null> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  return toSafeUser(user);
}

export async function createTeamMember(input: {
  name: string;
  email: string;
  password: string;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw Errors.conflict("An account with this email already exists.");
  }

  const passwordHash = await hashPassword(input.password);
  return prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: Role.TEAM_MEMBER,
    },
  });
}

export async function getTeamInviteDetails(token: string) {
  const payload = await verifyTeamInviteToken(token);
  if (!payload) {
    throw Errors.badRequest("This invite link is invalid or has expired.");
  }

  const [user, event] = await Promise.all([
    prisma.user.findUnique({ where: { id: payload.userId } }),
    prisma.event.findUnique({
      where: { id: payload.eventId },
      select: { id: true, name: true },
    }),
  ]);

  if (!user || user.email !== payload.email) {
    throw Errors.notFound("This invite is no longer valid.");
  }

  if (user.passwordHash.slice(-16) !== payload.ph) {
    throw Errors.conflict("This invite has already been accepted. Please sign in.");
  }

  return {
    email: user.email,
    name: user.name,
    eventId: event?.id ?? payload.eventId,
    eventName: event?.name ?? "Assigned Event",
  };
}

export async function acceptTeamInvite(
  token: string,
  input: { name: string; password: string },
) {
  const payload = await verifyTeamInviteToken(token);
  if (!payload) {
    throw Errors.badRequest("This invite link is invalid or has expired.");
  }

  const user = await prisma.user.findUnique({ where: { id: payload.userId } });
  if (!user || user.email !== payload.email) {
    throw Errors.notFound("This invite is no longer valid.");
  }

  if (user.passwordHash.slice(-16) !== payload.ph) {
    throw Errors.conflict("This invite has already been accepted. Please sign in.");
  }

  const newPasswordHash = await hashPassword(input.password);
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      name: input.name,
      passwordHash: newPasswordHash,
    },
  });

  const sessionToken = await createSessionToken({
    userId: updated.id,
    role: updated.role,
    name: updated.name,
  });
  await setSessionCookie(sessionToken);

  return {
    user: toSafeUser(updated),
    eventId: payload.eventId,
  };
}
