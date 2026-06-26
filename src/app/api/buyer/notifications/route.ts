import { connectDB } from "@/lib/db";
import Notification from "@/lib/models/Notification";
import { getAuthUser } from "@/lib/getAuthUser";
import { canUseFavoritesAndSavedSearches } from "@/lib/auth/endUser";

/**
 * GET /api/buyer/notifications
 * In-app alerts for buyers and agents (saved-search matches).
 */
export async function GET(): Promise<Response> {
  const user = await getAuthUser();
  if (!user || !canUseFavoritesAndSavedSearches(user)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const notifications = await Notification.find({
    $or: [{ userId: user._id }, { buyerId: user._id }],
  })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return Response.json({ notifications, unreadCount });
}

/**
 * PATCH /api/buyer/notifications
 * Mark ALL notifications as read for the current user.
 */
export async function PATCH(): Promise<Response> {
  const user = await getAuthUser();
  if (!user || !canUseFavoritesAndSavedSearches(user)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  await Notification.updateMany(
    {
      $or: [{ userId: user._id }, { buyerId: user._id }],
      isRead: false,
    },
    { $set: { isRead: true } }
  );

  return Response.json({ message: "All notifications marked as read" });
}
