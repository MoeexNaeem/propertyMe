import {
  PASSWORD_RESET_SUCCESS_MESSAGE,
  requestPasswordReset,
} from "@/lib/auth/passwordReset";
import { getClientIP, rateLimitCheck, createRateLimitResponse } from "@/lib/rateLimiter";

interface ForgotPasswordBody {
  readonly email?: string;
}

export async function POST(req: Request): Promise<Response> {
  const clientIP = getClientIP(req);
  const limitInfo = rateLimitCheck(clientIP, {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
    keyPrefix: "forgot_password",
  });

  if (!limitInfo.allowed) {
    return createRateLimitResponse(limitInfo);
  }

  try {
    const { email }: ForgotPasswordBody = await req.json();
    const result = await requestPasswordReset(email ?? "");

    if (!result.ok) {
      return Response.json({ error: result.error }, { status: result.status });
    }

    return Response.json({ message: PASSWORD_RESET_SUCCESS_MESSAGE });
  } catch (err) {
    console.error("[auth/forgot-password]", err);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
