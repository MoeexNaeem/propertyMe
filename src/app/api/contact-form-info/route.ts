import { NextResponse } from "next/server";

/**
 * GET /api/contact-form-info
 * Returns configuration for contact forms
 */
export async function GET() {
  try {
    return NextResponse.json({
      success: true,
      contact: {
        email: process.env.CONTACT_EMAIL || "contact@sglanded.com",
        phone: process.env.CONTACT_PHONE || "+65 xxxx xxxx",
      },
    });
  } catch (error) {
    console.error("Contact form info error:", error);
    return NextResponse.json(
      { error: "Failed to get contact information" },
      { status: 500 }
    );
  }
}
