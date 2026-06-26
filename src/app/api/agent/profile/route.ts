import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { getAuthUser } from "@/lib/getAuthUser";
import { deleteFromBunnyStorage } from "@/lib/bunny";

interface ProfileImagePayload {
  readonly url: string;
  readonly public_id: string;
}

interface ProfileUpdateBody {
  name?: string;
  phone?: string;
  designation?: string;
  profileImage?: ProfileImagePayload;
}

interface ProfileUpdatePatch {
  name?: string;
  phone?: string;
  designation?: string;
  profileImage?: ProfileImagePayload;
}

/* -------------------------------
   PUT: Update agent profile
--------------------------------- */
export async function PUT(req: Request): Promise<Response> {
  try {
    await connectDB();

    const user = await getAuthUser();

    if (!user || user.role !== "agent") {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body: ProfileUpdateBody = await req.json();

    /* ---------- Field validation ---------- */
    if (body.name && body.name.length < 2) {
      return Response.json(
        { error: "Name must be at least 2 characters" },
        { status: 400 }
      );
    }

    if (body.phone && body.phone.length < 6) {
      return Response.json(
        { error: "Invalid phone number" },
        { status: 400 }
      );
    }

    /* ---------- Handle profile image deletion ---------- */
    if (body.profileImage) {
      const { url, public_id } = body.profileImage;

      if (!url || !public_id) {
        return Response.json(
          { error: "Invalid profile image data" },
          { status: 400 }
        );
      }

      // Delete old profile image from Bunny Storage if it exists
      if (user.role === "agent" && "profileImage" in user && user.profileImage?.public_id) {
        try {
          await deleteFromBunnyStorage(user.profileImage.public_id);
        } catch (err: unknown) {
          console.error("Bunny Storage delete error:", err);
          // Continue even if delete fails
        }
      }
    }

    /* ---------- Prepare update object ---------- */
    const updateObj: ProfileUpdatePatch = {};
    
    if (body.name) {
      updateObj.name = body.name.trim();
    }
    
    if (body.phone) {
      updateObj.phone = body.phone.trim();
    }
    
    if (body.designation) {
      updateObj.designation = body.designation.trim();
    }
    
    if (body.profileImage) {
      updateObj.profileImage = body.profileImage;
    }

    /* ---------- Update user ---------- */
    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      updateObj,
      { new: true }
    ).select("-password -resetToken -resetTokenExpiry").lean();

    if (!updatedUser) {
      return Response.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    return Response.json(updatedUser);
  } catch (err: unknown) {
    console.error("Update profile error:", err);

    return Response.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
