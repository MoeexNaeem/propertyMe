import { getAppBaseUrl } from "@/lib/appUrl";
import { getAgentPhoneCheckAlertEmail } from "@/lib/email/agentManualReviewAlert";
import { isEmailConfigured, transporter } from "@/lib/email/transporter";

export interface AgentManualReviewAlertParams {
  agentId: string;
  name: string;
  email: string;
  phone: string;
  ceaRegistrationNumber: string;
  ceaDatasetCheckStatus: string;
  ceaPhoneCheckStatus: string;
  verificationMessage: string;
}

function formatStatusLabel(status: string): string {
  return status.replace(/_/g, " ");
}

export async function sendAgentManualReviewAlertEmail(
  params: AgentManualReviewAlertParams
): Promise<void> {
  if (!isEmailConfigured()) {
    console.warn(
      "[email] Skipping agent manual review alert — EMAIL_USER / EMAIL_PASS not configured"
    );
    return;
  }

  const to = getAgentPhoneCheckAlertEmail();
  const baseUrl = getAppBaseUrl();
  const reviewUrl = `${baseUrl}/admin/verifyAgents`;

  await transporter.sendMail({
    from: `"SGLanded" <${process.env.EMAIL_USER}>`,
    to,
    subject: `[SGLanded] Agent signup needs manual review — ${params.name}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #111;">
        <div style="margin-bottom: 24px;">
          <span style="font-size: 22px; font-weight: 700; color: #e11d48;">SGLanded</span>
        </div>

        <h2 style="font-size: 18px; margin-bottom: 8px;">New agent signup requires manual checking</h2>
        <p style="color: #555; margin-top: 0;">
          An agent registered but automatic verification did not fully pass. Please review their details in the admin panel.
        </p>

        <div style="background: #f9f9f9; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0;">
          <table style="width:100%; font-size: 14px; color: #374151; border-collapse: collapse;">
            <tr>
              <td style="padding: 4px 0; width: 160px; color: #6b7280;">Name</td>
              <td style="padding: 4px 0; font-weight: 600;">${params.name}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #6b7280;">Email</td>
              <td style="padding: 4px 0;">${params.email}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #6b7280;">Phone</td>
              <td style="padding: 4px 0;">${params.phone}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #6b7280;">CEA number</td>
              <td style="padding: 4px 0;">${params.ceaRegistrationNumber}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #6b7280;">CEA dataset check</td>
              <td style="padding: 4px 0;">${formatStatusLabel(params.ceaDatasetCheckStatus)}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #6b7280;">Phone check</td>
              <td style="padding: 4px 0;">${formatStatusLabel(params.ceaPhoneCheckStatus)}</td>
            </tr>
          </table>
        </div>

        <p style="font-size: 14px; color: #374151; margin: 16px 0;">
          <strong>Summary:</strong> ${params.verificationMessage}
        </p>

        <a href="${reviewUrl}"
           style="display:inline-block;background:#e11d48;color:white;padding:12px 28px;text-decoration:none;border-radius:6px;font-weight:600;font-size:14px;">
          Review in admin panel
        </a>

        <p style="margin-top: 32px; font-size: 12px; color: #9ca3af;">
          Agent ID: ${params.agentId}
        </p>
      </div>
    `,
  });
}
