/**
 * POST /api/contact-submissions
 * Public endpoint - Submit a new contact form
 * No authentication required
 */

import { connectDB } from "@/lib/db";
import ContactSubmission from "@/lib/models/ContactSubmission";
import Property from "@/lib/models/Property";
import User from "@/lib/models/User";
import { ContactSubmissionResponse } from "@/lib/types/contact";
import { getClientIP, rateLimitCheck, createRateLimitResponse } from "@/lib/rateLimiter";
import { isValidEmail } from "@/lib/validation";
import mongoose from "mongoose";

interface RequestBody {
  name: string;
  email: string;
  phone?: string;
  interest: string;
  message: string;
  agentId?: string;
  propertyId?: string;
  source?: string;
}

export async function POST(request: Request): Promise<Response> {
  try {
    // Rate limiting: 5 submissions per 15 minutes per IP
    const clientIP = getClientIP(request);
    const limitInfo = rateLimitCheck(clientIP, {
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
      keyPrefix: "contact_form",
    });

    if (!limitInfo.allowed) {
      return createRateLimitResponse(limitInfo);
    }

    const body: RequestBody = await request.json();

    // ============ VALIDATION ============
    if (!body.name || body.name.trim().length === 0) {
      return Response.json(
        { error: "Name is required" } as ContactSubmissionResponse,
        { status: 400 }
      );
    }

    if (!body.email || body.email.trim().length === 0) {
      return Response.json(
        { error: "Email is required" } as ContactSubmissionResponse,
        { status: 400 }
      );
    }

    if (!body.interest || body.interest.trim().length === 0) {
      return Response.json(
        { error: "Interest is required" } as ContactSubmissionResponse,
        { status: 400 }
      );
    }

    if (!body.message || body.message.trim().length < 10) {
      return Response.json(
        {
          error: "Message must be at least 10 characters long",
        } as ContactSubmissionResponse,
        { status: 400 }
      );
    }

    // Email validation
    if (!isValidEmail(body.email)) {
      return Response.json(
        { error: "Invalid email address" } as ContactSubmissionResponse,
        { status: 400 }
      );
    }

    // ============ DATABASE INSERTION ============
    await connectDB();

    const submissionPayload: Record<string, unknown> = {
      name: body.name.trim(),
      email: body.email.toLowerCase().trim(),
      phone: body.phone ? body.phone.trim() : undefined,
      interest: body.interest,
      message: body.message.trim(),
      ipAddress: request.headers.get("x-forwarded-for") || "unknown",
      userAgent: request.headers.get("user-agent") || undefined,
      eventType: "contact_form",
      source: body.source?.trim() || "contact_page",
    };

    if (body.agentId && mongoose.Types.ObjectId.isValid(body.agentId)) {
      submissionPayload.agentId = new mongoose.Types.ObjectId(body.agentId);
    }
    if (body.propertyId && mongoose.Types.ObjectId.isValid(body.propertyId)) {
      submissionPayload.propertyId = new mongoose.Types.ObjectId(
        body.propertyId
      );
    }

    const submission = new ContactSubmission(submissionPayload);

    const savedSubmission = await submission.save();

    if (
      body.propertyId &&
      mongoose.Types.ObjectId.isValid(body.propertyId)
    ) {
      Property.findByIdAndUpdate(body.propertyId, {
        $inc: { contactFormCount: 1 },
      }).catch(() => {});
    }

    // Log submission for monitoring
    console.log(`New contact submission: ${savedSubmission._id}`);

    // Convert to plain object for response
    const submissionObj = savedSubmission.toObject ? savedSubmission.toObject() : JSON.parse(JSON.stringify(savedSubmission));

    return Response.json(
      {
        success: true,
        message: "Thank you for your submission. We will get back to you soon!",
        data: {
          ...submissionObj,
          _id: submissionObj._id?.toString() || submissionObj._id,
        },
      } as ContactSubmissionResponse,
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("Contact form submission error:", err);

    if (err instanceof Error && err.message.includes("validation")) {
      return Response.json(
        {
          error: "Invalid submission data",
        } as ContactSubmissionResponse,
        { status: 400 }
      );
    }

    return Response.json(
      {
        error: "Failed to process contact form submission",
      } as ContactSubmissionResponse,
      { status: 500 }
    );
  }
}

/**
 * GET /api/contact-submissions
 * Admin endpoint - Retrieve all submissions with filters and pagination
 * Requires admin authentication
 */

import { isAnyAdmin } from "@/lib/adminAuth";

interface FilterQuery {
  status?: string;
  interest?: string;
  createdAt?: {
    $gte?: Date;
    $lte?: Date;
  };
  $or?: Array<Record<string, unknown>>;
}

/** Match phone numbers regardless of spaces, dashes, or country code formatting. */
function flexiblePhoneRegex(digits: string): string {
  return digits
    .split("")
    .map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("\\D*");
}

async function buildSubmissionSearchOrClause(
  search: string
): Promise<Array<Record<string, unknown>>> {
  const trimmed = search.trim();
  const or: Array<Record<string, unknown>> = [
    { name: { $regex: trimmed, $options: "i" } },
    { email: { $regex: trimmed, $options: "i" } },
    { message: { $regex: trimmed, $options: "i" } },
    { phone: { $regex: trimmed, $options: "i" } },
  ];

  const digits = trimmed.replace(/\D/g, "");
  if (digits.length >= 4) {
    const phonePattern = flexiblePhoneRegex(digits);
    or.push({ phone: { $regex: phonePattern, $options: "i" } });

    const agents = await User.find({
      phone: { $regex: phonePattern, $options: "i" },
    })
      .select("_id")
      .lean();

    const agentIds = agents.map((a) => a._id);
    if (agentIds.length > 0) {
      or.push({ agentId: { $in: agentIds } });
    }
  }

  return or;
}

export async function GET(request: Request): Promise<Response> {
  try {
    // ============ AUTHENTICATION CHECK ============
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can view submissions." },
        { status: 403 }
      );
    }

    // ============ EXTRACT QUERY PARAMETERS ============
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const interest = url.searchParams.get("interest");
    const search = url.searchParams.get("search");
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");
    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "20");

    if (limit > 100) {
      return Response.json(
        { error: "Limit cannot exceed 100" },
        { status: 400 }
      );
    }

    // ============ BUILD FILTER QUERY ============
    const filters: FilterQuery = {};

    if (status && status !== "all") {
      filters.status = status;
    }

    if (interest) {
      filters.interest = interest;
    }

    if (startDate || endDate) {
      filters.createdAt = {};
      if (startDate) {
        filters.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        filters.createdAt.$lte = new Date(endDate);
      }
    }

    await connectDB();

    if (search) {
      filters.$or = await buildSubmissionSearchOrClause(search);
    }

    // ============ DATABASE QUERY ============
    const skip = (page - 1) * limit;
    const submissions = await ContactSubmission.find(filters)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: "agentId", select: "name phone email" })
      .populate({ path: "propertyId", select: "propertyTitle" })
      .lean();

    const total = await ContactSubmission.countDocuments(filters);
    const pages = Math.ceil(total / limit);

    return Response.json({
      success: true,
      data: submissions,
      total,
      page,
      pages,
    });
  } catch (err: unknown) {
    console.error("Fetch submissions error:", err);
    return Response.json(
      { error: "Failed to fetch submissions" },
      { status: 500 }
    );
  }
}
