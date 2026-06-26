/**
 * POST /api/track
 * Logs a click event — no auth required (public endpoint)
 * Rate limited to prevent abuse
 * Body: { eventType, source, agentId?, propertyId? }
 */

import { connectDB } from "@/lib/db";
import ContactSubmission, { ContactInterest } from "@/lib/models/ContactSubmission";
import Property from "@/lib/models/Property";
import User from "@/lib/models/User";
import {
  getClientIP,
  rateLimitCheck,
  createRateLimitResponse,
} from "@/lib/rateLimiter";
import mongoose from "mongoose";

const VALID_EVENT_TYPES = [
  "whatsapp_click",
  "phone_click",
  "email_click",
] as const;

const VALID_SOURCES = [
  "property_detail",
  "agent_card",
  "listings",
  "contact_page",
] as const;

/** Must match ContactSubmission schema email `match` validator. */
const CONTACT_SUBMISSION_EMAIL =
  /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;

function contactSubmissionEmail(email?: string): string {
  if (email && CONTACT_SUBMISSION_EMAIL.test(email)) return email;
  return "noreply@sglanded.com";
}

export async function POST(req: Request): Promise<Response> {
  const clientIP = getClientIP(req);
  const limitInfo = rateLimitCheck(clientIP, {
    maxRequests: 30,
    windowMs: 60 * 1000,
    keyPrefix: "track",
  });
  if (!limitInfo.allowed) return createRateLimitResponse(limitInfo);

  try {
    const body = (await req.json()) as {
      eventType?: string;
      source?: string;
      agentId?: string;
      propertyId?: string;
    };
    const { eventType, source, agentId, propertyId } = body;

    if (
      !eventType ||
      !VALID_EVENT_TYPES.includes(
        eventType as (typeof VALID_EVENT_TYPES)[number]
      )
    ) {
      return Response.json({ error: "Invalid eventType" }, { status: 400 });
    }

    if (
      !source ||
      !VALID_SOURCES.includes(source as (typeof VALID_SOURCES)[number])
    ) {
      return Response.json({ error: "Invalid source" }, { status: 400 });
    }

    await connectDB();

    let agentName: string | undefined;
    let agentPhone: string | undefined;
    let agentEmail: string | undefined;
    if (agentId && mongoose.Types.ObjectId.isValid(agentId)) {
      const agent = await User.findById(agentId).select("name phone email").lean();
      if (agent) {
        agentName = agent.name;
        agentPhone = agent.phone ?? undefined;
        agentEmail = agent.email;
      }
    }

    let propertyTitle: string | undefined;
    if (propertyId && mongoose.Types.ObjectId.isValid(propertyId)) {
      const prop = await Property.findById(propertyId).select("propertyTitle").lean();
      propertyTitle = prop?.propertyTitle;
    }

    const eventLabel =
      eventType === "whatsapp_click"
        ? "WhatsApp tap"
        : eventType === "phone_click"
          ? "Phone tap"
          : "Email tap";

    const submissionData: Record<string, unknown> = {
      eventType,
      source,
      name: agentName ?? "Click Event",
      email: contactSubmissionEmail(agentEmail),
      phone: agentPhone,
      interest: ContactInterest.OTHER,
      message: [
        eventLabel,
        source ? `via ${source.replace(/_/g, " ")}` : "",
        propertyTitle ? `— ${propertyTitle}` : "",
      ]
        .filter(Boolean)
        .join(" "),
      ipAddress: clientIP,
      userAgent: req.headers.get("user-agent") ?? "",
    };

    if (agentId && mongoose.Types.ObjectId.isValid(agentId)) {
      submissionData.agentId = new mongoose.Types.ObjectId(agentId);
    }

    if (propertyId && mongoose.Types.ObjectId.isValid(propertyId)) {
      submissionData.propertyId = new mongoose.Types.ObjectId(propertyId);
    }

    await ContactSubmission.create(submissionData);

    if (propertyId && mongoose.Types.ObjectId.isValid(propertyId)) {
      const counterField =
        eventType === "whatsapp_click"
          ? "whatsappClickCount"
          : eventType === "phone_click"
            ? "phoneClickCount"
            : eventType === "email_click"
              ? "emailClickCount"
              : null;

      if (counterField) {
        Property.findByIdAndUpdate(propertyId, {
          $inc: { [counterField]: 1 },
        }).catch(() => {});
      }
    }

    return Response.json({ success: true }, { status: 201 });
  } catch {
    return Response.json({ error: "Failed to track event" }, { status: 500 });
  }
}
