import { SignJWT, jwtVerify } from "jose";
import { getEnv } from "@/lib/env";

const INVITE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export interface TeamInvitePayload {
  userId: string;
  email: string;
  eventId: string;
  ph: string;
}

function getSecretKey() {
  return new TextEncoder().encode(getEnv().AUTH_SECRET);
}

export async function createTeamInviteToken(
  payload: TeamInvitePayload,
): Promise<string> {
  return new SignJWT({
    purpose: "team_invite",
    userId: payload.userId,
    email: payload.email,
    eventId: payload.eventId,
    ph: payload.ph,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${INVITE_MAX_AGE}s`)
    .sign(getSecretKey());
}

export async function verifyTeamInviteToken(
  token: string,
): Promise<TeamInvitePayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      payload.purpose !== "team_invite" ||
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.eventId !== "string" ||
      typeof payload.ph !== "string"
    ) {
      return null;
    }

    return {
      userId: payload.userId,
      email: payload.email,
      eventId: payload.eventId,
      ph: payload.ph,
    };
  } catch {
    return null;
  }
}
