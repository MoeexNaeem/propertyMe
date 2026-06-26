import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import bcrypt from "bcrypt";
import {
  sanitizeInput,
  validatePasswordStrength,
  isValidCeaRegistrationNumber,
} from "@/lib/validation";
import { getClientIP, rateLimitCheck, createRateLimitResponse } from "@/lib/rateLimiter";
import { runFullAgentCeaVerification } from "@/lib/cea/ceaAgentVerification";
import { agentSignupRequiresManualReview } from "@/lib/email/agentManualReviewAlert";
import { sendAgentManualReviewAlertEmail } from "@/lib/email/sendAgentManualReviewAlertEmail";
import { CeaPhoneCheckStatus as UserCeaPhoneStatus } from "@/lib/models/User";

interface AgentSignupBody {
  readonly name: string;
  readonly email: string;
  readonly password: string;
  readonly confirmPassword: string;
  readonly phone: string;
  readonly ceaRegistrationNumber: string;
  readonly designation?: string;
  readonly profileImage?: string;
}

export async function POST(req: Request): Promise<Response> {
  try {
    const clientIP = getClientIP(req);
    const limitInfo = rateLimitCheck(clientIP, {
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
      keyPrefix: "agent_signup",
    });

    if (!limitInfo.allowed) {
      return createRateLimitResponse(limitInfo);
    }

    await connectDB();

    const {
      name,
      email,
      password,
      confirmPassword,
      phone,
      ceaRegistrationNumber,
      designation,
    }: AgentSignupBody = await req.json();

    if (!name || !email || !password || !confirmPassword || !phone || !ceaRegistrationNumber) {
      return Response.json({ error: "All fields are required" }, { status: 400 });
    }

    if (password !== confirmPassword) {
      return Response.json({ error: "Passwords do not match" }, { status: 400 });
    }

    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.isValid) {
      return Response.json(
        { error: passwordValidation.errors[0] || "Invalid password" },
        { status: 400 }
      );
    }

    const cleanName = sanitizeInput(name);
    const cleanEmail = email.toLowerCase().trim();
    const cleanPhone = sanitizeInput(phone);
    const cleanCEA = sanitizeInput(ceaRegistrationNumber).toUpperCase();
    const cleanDesignation = sanitizeInput(designation || "Property Agent");

    if (!isValidCeaRegistrationNumber(cleanCEA)) {
      return Response.json(
        {
          error:
            "Invalid CEA registration number. Expected format like R015018I or P015022G.",
        },
        { status: 400 }
      );
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return Response.json({ error: "This email is already registered" }, { status: 400 });
    }

    const existingCEA = await User.findOne({ ceaRegistrationNumber: cleanCEA });
    if (existingCEA) {
      return Response.json(
        { error: "This CEA Registration Number is already in use" },
        { status: 400 }
      );
    }

    const hashed = await bcrypt.hash(password, 10);

    const verification = await runFullAgentCeaVerification({
      fullName: cleanName,
      phone: cleanPhone,
      ceaRegistrationNumber: cleanCEA,
    });

    const { ceaCheck, phoneCheck, combined } = verification;

    const created = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashed,
      phone: cleanPhone,
      ceaRegistrationNumber: cleanCEA,
      designation: cleanDesignation,
      profileImage: undefined,
      role: "agent",
      isVerified: combined.verified,
      verificationStatus: combined.verified ? "verified" : "pending",
      ceaDatasetCheckStatus: ceaCheck.status,
      ceaDatasetCheckedAt: ceaCheck.checkedAt,
      ceaDatasetMatchedName: ceaCheck.matchedName ?? null,
      ceaDatasetRegistrationStartDate: ceaCheck.registrationStartDate ?? null,
      ceaDatasetRegistrationEndDate: ceaCheck.registrationEndDate ?? null,
      ceaDatasetError: ceaCheck.error ?? null,
      ceaPhoneCheckStatus: phoneCheck.status as UserCeaPhoneStatus,
      ceaPhoneCheckedAt: phoneCheck.checkedAt,
      ceaPhoneCheckError: phoneCheck.error ?? null,
    });

    if (agentSignupRequiresManualReview(combined.verified)) {
      void sendAgentManualReviewAlertEmail({
        agentId: String(created._id),
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        ceaRegistrationNumber: cleanCEA,
        ceaDatasetCheckStatus: ceaCheck.status,
        ceaPhoneCheckStatus: phoneCheck.status,
        verificationMessage: combined.message,
      }).catch((emailErr: unknown) => {
        console.error("Agent manual review alert email failed:", emailErr);
      });
    }

    return Response.json({
      message: combined.verified
        ? "Account created. CEA verification passed."
        : "Account created. CEA verification did not pass — please review your details.",
      ceaDatasetCheckStatus: ceaCheck.status,
      ceaPhoneCheckStatus: phoneCheck.status,
      ceaVerified: combined.verified,
      verificationMessage: combined.message,
      userId: created._id,
    });
  } catch (err: unknown) {
    console.error("Agent signup error:", err);
    return Response.json({ error: "Failed to create account" }, { status: 500 });
  }
}
