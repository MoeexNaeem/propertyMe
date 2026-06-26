import { connectDB } from "@/lib/db";
import Notification from "@/lib/models/Notification";
import { getAuthUser } from "@/lib/getAuthUser";
import { canUseFavoritesAndSavedSearches } from "@/lib/auth/endUser";
import mongoose from "mongoose";

/**
 * PATCH /api/buyer/notifications/[id]
 * Mark a single notification as read.
 */
export async function PATCH(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const user = await getAuthUser();
  if (!user || !canUseFavoritesAndSavedSearches(user)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return Response.json({ error: "Invalid ID" }, { status: 400 });
  }

  await connectDB();

  await Notification.findOneAndUpdate(
    {
      _id: id,
      $or: [{ userId: user._id }, { buyerId: user._id }],
    },
    { $set: { isRead: true } }
  );

  return Response.json({ message: "Marked as read" });
}
