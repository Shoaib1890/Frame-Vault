import { getSessionFromRequest } from "@/lib/auth/session";
import { requireAuth, requireEventOwner } from "@/lib/authorization";
import { handleApiError, successResponse } from "@/lib/api/response";
import { generateMemberInvitePath } from "@/server/services/event.service";
import { Role } from "@/generated/prisma/client";
import { Errors } from "@/lib/api/errors";

type Params = { params: Promise<{ eventId: string; userId: string }> };

export async function POST(request: Request, { params }: Params) {
  try {
    const session = await requireAuth(await getSessionFromRequest(request));
    if (session.role !== Role.ADMIN) throw Errors.forbidden();

    const { eventId, userId } = await params;
    await requireEventOwner(eventId, session.userId);

    const invite = await generateMemberInvitePath(eventId, session.userId, userId);
    return successResponse({ invite });
  } catch (error) {
    return handleApiError(error);
  }
}
