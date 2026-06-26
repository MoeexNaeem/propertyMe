import { transporter } from "./transporter";

/**
 * Send password reset email to user
 * @param email - User email address
 * @param resetLink - Password reset link with token
 * @returns Promise<void>
 */
export async function sendResetEmail(
  email: string,
  resetLink: string
): Promise<void> {
  await transporter.sendMail({
    from: `"SGLanded" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Reset your password",
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Password Reset</h2>
        <p>You requested a password reset for your SGLanded agent account.</p>
        <p>
          <a href="${resetLink}" 
             style="background:#e11d48;color:white;padding:10px 20px;text-decoration:none;border-radius:5px;">
             Reset Password
          </a>
        </p>
        <p>This link expires in 15 minutes.</p>
      </div>
    `,
  });
}
