import { connectDB } from "@/lib/db";
import SavedSearch, { ISavedSearchFilters } from "@/lib/models/SavedSearch";
import { getAuthUser } from "@/lib/getAuthUser";
import { canUseFavoritesAndSavedSearches } from "@/lib/auth/endUser";
import mongoose from "mongoose";

/**
 * DELETE /api/buyer/saved-searches/[id]
 * Remove a saved search owned by the current buyer.
 */
export async function DELETE(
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

  const deleted = await SavedSearch.findOneAndDelete({
    _id: id,
    buyerId: user._id,
  });

  if (!deleted) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({ message: "Deleted" });
}

/**
 * PATCH /api/buyer/saved-searches/[id]
 * Toggle alertEnabled or rename a saved search.
 * Body: { name?: string; alertEnabled?: boolean; filters?: ISavedSearchFilters }
 */
export async function PATCH(
  req: Request,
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

  let body: { name?: string; alertEnabled?: boolean; filters?: ISavedSearchFilters };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const update: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) {
    update.name = body.name.trim();
  }
  if (typeof body.alertEnabled === "boolean") {
    update.alertEnabled = body.alertEnabled;
  }
  if (body.filters && typeof body.filters === "object") {
    update.filters = body.filters;
  }

  if (Object.keys(update).length === 0) {
    return Response.json({ error: "No valid fields provided" }, { status: 400 });
  }

  await connectDB();

  const updated = await SavedSearch.findOneAndUpdate(
    { _id: id, buyerId: user._id },
    { $set: update },
    { new: true }
  ).lean();

  if (!updated) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({ search: updated, message: "Updated" });
}
