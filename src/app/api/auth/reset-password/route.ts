import { confirmPasswordReset } from "@/lib/auth/passwordReset";
import { getClientIP, rateLimitCheck, createRateLimitResponse } from "@/lib/rateLimiter";

interface ResetPasswordBody {
  readonly email?: string;
  readonly otp?: string;
  readonly token?: string;
  readonly password?: string;
}

export async function POST(req: Request): Promise<Response> {
  const clientIP = getClientIP(req);
  const limitInfo = rateLimitCheck(clientIP, {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
    keyPrefix: "reset_password",
  });

  if (!limitInfo.allowed) {
    return createRateLimitResponse(limitInfo);
  }

  try {
    const body: ResetPasswordBody = await req.json();
    const result = await confirmPasswordReset(body);

    if (!result.ok) {
      return Response.json({ error: result.error }, { status: result.status });
    }

    return Response.json({ message: result.message });
  } catch (err) {
    console.error("[auth/reset-password]", err);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
