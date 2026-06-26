import { getAppBaseUrl } from "@/lib/appUrl";
import { assertEmailConfigured, transporter } from "./transporter";

/**
 * Send a 6-digit OTP for password reset.
 */
export async function sendPasswordResetOtpEmail(
  email: string,
  otp: string
): Promise<void> {
  assertEmailConfigured();

  const resetUrl = `${getAppBaseUrl()}/reset-password?email=${encodeURIComponent(email)}`;

  await transporter.sendMail({
    from: `"SGLanded" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Your SGLanded password reset code",
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 480px;">
        <h2 style="margin: 0 0 12px;">Password Reset</h2>
        <p style="color: #374151; line-height: 1.5;">
          You requested a password reset for your SGLanded account.
          Use the verification code below to reset your password:
        </p>
        <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #e11d48; margin: 24px 0;">
          ${otp}
        </p>
        <p style="color: #374151; line-height: 1.5;">
          This code expires in 15 minutes.
        </p>
        <p style="color: #6b7280; font-size: 14px; line-height: 1.5;">
          Or open
          <a href="${resetUrl}" style="color: #e11d48;">the reset password page</a>
          and enter the code there.
        </p>
        <p style="color: #9ca3af; font-size: 13px; margin-top: 24px;">
          If you did not request this, you can safely ignore this email.
        </p>
      </div>
    `,
  });
}

