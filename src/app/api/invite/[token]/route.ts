import { acceptInviteSchema } from "@/lib/validation/schemas";
import {
  handleApiError,
  parseJsonBody,
  successResponse,
} from "@/lib/api/response";
import {
  acceptTeamInvite,
  getTeamInviteDetails,
} from "@/server/services/auth.service";
import { Errors } from "@/lib/api/errors";
import { ZodError } from "zod";

type Params = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { token } = await params;
    const invite = await getTeamInviteDetails(token);
    return successResponse({ invite });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const { token } = await params;
    const body = await parseJsonBody(request, acceptInviteSchema);
    const result = await acceptTeamInvite(token, {
      name: body.name,
      password: body.password,
    });
    return successResponse(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return handleApiError(
        Errors.validation(error.issues[0]?.message ?? "Validation failed."),
      );
    }
    return handleApiError(error);
  }
}
