import crypto from "crypto";
import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { sendPasswordResetOtpEmail } from "@/lib/email/sendPasswordResetOtpEmail";
import { isEmailConfigured } from "@/lib/email/transporter";
import { validatePasswordStrength } from "@/lib/validation";
import bcrypt from "bcrypt";

const OTP_EXPIRY_MS = 15 * 60 * 1000;
const RESETTABLE_ROLES = ["agent", "buyer"] as const;

export function normalizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

export function generateOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashResetCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

export type PasswordResetRequestResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

export async function requestPasswordReset(
  rawEmail: string
): Promise<PasswordResetRequestResult> {
  if (!rawEmail?.trim()) {
    return { ok: false, status: 400, error: "Email is required" };
  }

  if (!isEmailConfigured()) {
    if (process.env.NODE_ENV !== "development") {
      console.error("[passwordReset] EMAIL_USER / EMAIL_PASS not configured");
      return {
        ok: false,
        status: 503,
        error: "Email service is not configured. Please contact support.",
      };
    }
  }

  await connectDB();

  const email = normalizeEmail(rawEmail);
  const user = await User.findOne({
    email,
    role: { $in: RESETTABLE_ROLES },
    isDeleted: { $ne: true },
  });

  if (!user) {
    return { ok: true };
  }

  const otp = generateOtp();
  user.resetToken = hashResetCode(otp);
  user.resetTokenExpiry = new Date(Date.now() + OTP_EXPIRY_MS);
  await user.save();

  try {
    if (isEmailConfigured()) {
      await sendPasswordResetOtpEmail(user.email, otp);
    } else if (process.env.NODE_ENV === "development") {
      console.log(
        `[passwordReset] DEV ONLY — OTP for ${user.email}: ${otp} (expires in 15 min)`
      );
    }
  } catch (err) {
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    await user.save();

    console.error("[passwordReset] Failed to send OTP email:", err);
    return {
      ok: false,
      status: 503,
      error: "Unable to send reset email. Please try again later.",
    };
  }

  return { ok: true };
}

export type PasswordResetConfirmResult =
  | { ok: true; message: string }
  | { ok: false; status: number; error: string };

export async function confirmPasswordReset(input: {
  email?: string;
  otp?: string;
  token?: string;
  password?: string;
}): Promise<PasswordResetConfirmResult> {
  const { email: rawEmail, otp, token, password } = input;

  if (!password) {
    return { ok: false, status: 400, error: "Password is required" };
  }

  const resetCode = (otp || token || "").trim();
  if (!resetCode) {
    return { ok: false, status: 400, error: "Verification code is required" };
  }

  const passwordValidation = validatePasswordStrength(password);
  if (!passwordValidation.isValid) {
    return {
      ok: false,
      status: 400,
      error: passwordValidation.errors[0] || "Invalid password",
    };
  }

  await connectDB();

  const hashedCode = hashResetCode(resetCode);

  const query: Record<string, unknown> = {
    role: { $in: RESETTABLE_ROLES },
    resetToken: hashedCode,
    resetTokenExpiry: { $gt: Date.now() },
    isDeleted: { $ne: true },
  };

  if (rawEmail?.trim()) {
    query.email = normalizeEmail(rawEmail);
  }

  const user = await User.findOne(query);

  if (!user) {
    return {
      ok: false,
      status: 400,
      error: "Invalid or expired verification code",
    };
  }

  user.password = await bcrypt.hash(password, 10);
  user.resetToken = undefined;
  user.resetTokenExpiry = undefined;
  await user.save();

  return { ok: true, message: "Password reset successful" };
}

export const PASSWORD_RESET_SUCCESS_MESSAGE =
  "If an account exists for that email, a verification code has been sent.";
