import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { AdminStatus } from "@/lib/models/User";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";

interface UpdateSubadminBody {
  readonly name?: string;
  readonly adminStatus?: "active" | "inactive";
}

/**
 * DELETE /api/admin/subadmins/[id]
 * Delete a subadmin account
 * Only super admin can delete subadmins
 */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const admin = await getAuthenticatedAdmin("super_admin");
    if (!admin) {
      return Response.json(
        { error: "Unauthorized. Only super admin can delete subadmins." },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!id) {
      return Response.json(
        { error: "Subadmin ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Find and verify it's a subadmin
    const subadmin = await User.findById(id);

    if (!subadmin) {
      return Response.json(
        { error: "Subadmin not found" },
        { status: 404 }
      );
    }

    if (subadmin.role !== "admin" || subadmin.adminRole !== "sub_admin") {
      return Response.json(
        { error: "Invalid target: not a subadmin" },
        { status: 400 }
      );
    }

    // Delete subadmin
    await User.findByIdAndDelete(id);

    return Response.json({
      message: "Subadmin deleted successfully",
      success: true,
    });
  } catch (err: unknown) {
    console.error("Delete subadmin error:", err);
    return Response.json(
      { error: "Failed to delete subadmin" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/subadmins/[id]
 * Update subadmin status or information
 * Only super admin can update subadmins
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const admin = await getAuthenticatedAdmin("super_admin");
    if (!admin) {
      return Response.json(
        { error: "Unauthorized. Only super admin can update subadmins." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const { name, adminStatus }: UpdateSubadminBody = await req.json();

    if (!id) {
      return Response.json(
        { error: "Subadmin ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const subadmin = await User.findById(id);

    if (!subadmin) {
      return Response.json(
        { error: "Subadmin not found" },
        { status: 404 }
      );
    }

    if (subadmin.role !== "admin" || subadmin.adminRole !== "sub_admin") {
      return Response.json(
        { error: "Invalid target: not a subadmin" },
        { status: 400 }
      );
    }

    // Update allowed fields
    if (name) subadmin.name = name;
    if (adminStatus) {
      // TYPE FIX: Validate and convert string to AdminStatus enum safely
      const validStatus = ["active", "inactive"].includes(adminStatus);
      if (validStatus) {
        subadmin.adminStatus = (adminStatus === "active" ? AdminStatus.ACTIVE : AdminStatus.INACTIVE) as unknown as typeof subadmin.adminStatus;
      }
    }

    await subadmin.save();

    // TYPE FIX: Exclude password from response by omitting it from the output
    const updatedData = subadmin.toObject();
    const { password, ...subadminWithoutPassword } = updatedData;

    return Response.json({
      message: "Subadmin updated successfully",
      success: true,
      subadmin: subadminWithoutPassword,
    });
  } catch (err: unknown) {
    console.error("Update subadmin error:", err);
    return Response.json(
      { error: "Failed to update subadmin" },
      { status: 500 }
    );
  }
}
