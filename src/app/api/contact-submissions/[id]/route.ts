/**
 * /api/contact-submissions/[id]
 * Endpoints for individual submission operations
 */

import { connectDB } from "@/lib/db";
import ContactSubmission from "@/lib/models/ContactSubmission";
import { isAnyAdmin } from "@/lib/adminAuth";
import { ContactSubmissionResponse } from "@/lib/types/contact";

/**
 * GET /api/contact-submissions/[id]
 * Admin endpoint - Get a single submission by ID
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    // ============ AUTHENTICATION CHECK ============
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    // ============ DATABASE QUERY ============
    await connectDB();

    const { id } = await params;

    // Validate MongoDB ID format
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return Response.json(
        { error: "Invalid submission ID" } as ContactSubmissionResponse,
        { status: 400 }
      );
    }

    const submission = await ContactSubmission.findById(id).lean();

    if (!submission) {
      return Response.json(
        { error: "Submission not found" } as ContactSubmissionResponse,
        { status: 404 }
      );
    }

    // Convert ObjectId to string
    const submissionObj = {
      ...submission,
      _id: submission._id?.toString() || submission._id,
    };

    return Response.json({
      success: true,
      message: "Submission retrieved successfully",
      data: submissionObj,
    } as unknown as ContactSubmissionResponse);
  } catch (err: unknown) {
    console.error("Fetch submission error:", err);
    return Response.json(
      { error: "Failed to fetch submission" } as ContactSubmissionResponse,
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/contact-submissions/[id]
 * Admin endpoint - Update submission status and notes
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    // ============ AUTHENTICATION CHECK ============
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    // ============ PARSE REQUEST ============
    const body = await request.json();
    const { status, notes } = body;

    if (!status) {
      return Response.json(
        { error: "Status is required" } as ContactSubmissionResponse,
        { status: 400 }
      );
    }

    const validStatuses = ["new", "reviewed", "contacted", "resolved"];
    if (!validStatuses.includes(status)) {
      return Response.json(
        { error: "Invalid status value" } as ContactSubmissionResponse,
        { status: 400 }
      );
    }

    // ============ DATABASE UPDATE ============
    await connectDB();

    const { id } = await params;

    // Validate MongoDB ID format
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return Response.json(
        { error: "Invalid submission ID" } as ContactSubmissionResponse,
        { status: 400 }
      );
    }

    const updatedSubmission = await ContactSubmission.findByIdAndUpdate(
      id,
      {
        status,
        notes: notes || null,
        respondedAt: status !== "new" ? new Date() : null,
      },
      { new: true, lean: true }
    );

    if (!updatedSubmission) {
      return Response.json(
        { error: "Submission not found" } as ContactSubmissionResponse,
        { status: 404 }
      );
    }

    // Convert ObjectId to string
    const submissionObj = {
      ...updatedSubmission,
      _id: updatedSubmission._id?.toString() || updatedSubmission._id,
    };

    return Response.json({
      success: true,
      message: "Submission updated successfully",
      data: submissionObj,
    } as unknown as ContactSubmissionResponse);
  } catch (err: unknown) {
    console.error("Update submission error:", err);
    return Response.json(
      { error: "Failed to update submission" } as ContactSubmissionResponse,
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/contact-submissions/[id]
 * Admin endpoint - Delete a submission (soft delete recommended)
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    // ============ AUTHENTICATION CHECK ============
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    // ============ DATABASE DELETE ============
    await connectDB();

    const { id } = await params;

    // Validate MongoDB ID format
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return Response.json(
        { error: "Invalid submission ID" } as ContactSubmissionResponse,
        { status: 400 }
      );
    }

    const deletedSubmission = await ContactSubmission.findByIdAndDelete(id);

    if (!deletedSubmission) {
      return Response.json(
        { error: "Submission not found" } as ContactSubmissionResponse,
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      message: "Submission deleted successfully",
    } as ContactSubmissionResponse);
  } catch (err: unknown) {
    console.error("Delete submission error:", err);
    return Response.json(
      { error: "Failed to delete submission" } as ContactSubmissionResponse,
      { status: 500 }
    );
  }
}
