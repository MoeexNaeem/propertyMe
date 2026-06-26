import { getAppBaseUrl } from "@/lib/appUrl";
import { transporter } from "./transporter";

interface PropertyAlertEmailParams {
  recipientEmail: string;
  recipientName: string;
  recipientRole: "buyer" | "agent";
  savedSearchName: string;
  property: {
    id: string;
    title: string;
    price: number;
    district: string;
    bedrooms?: number;
    bathrooms?: number;
    propertyType: string;
    nearMrt?: string;
  };
}

function formatPrice(price: number): string {
  if (price >= 1_000_000) {
    return `S$${(price / 1_000_000).toFixed(2)}M`;
  }
  return `S$${price.toLocaleString()}`;
}

export async function sendPropertyAlertEmail({
  recipientEmail,
  recipientName,
  recipientRole,
  savedSearchName,
  property,
}: PropertyAlertEmailParams): Promise<void> {
  const baseUrl = getAppBaseUrl();
  const propertyUrl = `${baseUrl}/properties/${property.id}`;
  const manageAlertsPath =
    recipientRole === "agent" ? "/agent/saved-searches" : "/buyer/saved-searches";
  const manageAlertsUrl = `${baseUrl}${manageAlertsPath}`;

  await transporter.sendMail({
    from: `"SGLanded" <${process.env.EMAIL_USER}>`,
    to: recipientEmail,
    subject: `New match for your search "${savedSearchName}"`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #111;">
        <div style="margin-bottom: 24px;">
          <span style="font-size: 22px; font-weight: 700; color: #e11d48;">SGLanded</span>
        </div>

        <h2 style="font-size: 18px; margin-bottom: 4px;">New property match!</h2>
        <p style="color: #555; margin-top: 0;">
          Hi ${recipientName}, a new listing matches your saved search <strong>"${savedSearchName}"</strong>.
        </p>

        <div style="background: #f9f9f9; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0;">
          <h3 style="margin-top: 0; font-size: 16px;">${property.title}</h3>
          <table style="width:100%; font-size: 14px; color: #374151; border-collapse: collapse;">
            <tr>
              <td style="padding: 4px 0; width: 120px; color: #6b7280;">Price</td>
              <td style="padding: 4px 0; font-weight: 600; color: #e11d48;">${formatPrice(property.price)}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #6b7280;">Type</td>
              <td style="padding: 4px 0;">${property.propertyType}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; color: #6b7280;">District</td>
              <td style="padding: 4px 0;">${property.district}</td>
            </tr>
            ${property.bedrooms !== undefined ? `
            <tr>
              <td style="padding: 4px 0; color: #6b7280;">Bedrooms</td>
              <td style="padding: 4px 0;">${property.bedrooms}</td>
            </tr>` : ""}
            ${property.bathrooms !== undefined ? `
            <tr>
              <td style="padding: 4px 0; color: #6b7280;">Bathrooms</td>
              <td style="padding: 4px 0;">${property.bathrooms}</td>
            </tr>` : ""}
            ${property.nearMrt ? `
            <tr>
              <td style="padding: 4px 0; color: #6b7280;">Nearest MRT</td>
              <td style="padding: 4px 0;">${property.nearMrt}</td>
            </tr>` : ""}
          </table>
        </div>

        <a href="${propertyUrl}"
           style="display:inline-block;background:#e11d48;color:white;padding:12px 28px;text-decoration:none;border-radius:6px;font-weight:600;font-size:14px;">
          View Property
        </a>

        <p style="margin-top: 32px; font-size: 12px; color: #9ca3af;">
          You received this email because you have alerts enabled for your saved search.<br/>
          <a href="${manageAlertsUrl}" style="color: #e11d48; text-decoration: none;">Manage your alerts</a>
        </p>
      </div>
    `,
  });
}
