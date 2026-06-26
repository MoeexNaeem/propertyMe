import { connectDB } from "@/lib/db";
import SavedSearch, { ISavedSearchFilters } from "@/lib/models/SavedSearch";
import { getAuthUser } from "@/lib/getAuthUser";
import { canUseFavoritesAndSavedSearches } from "@/lib/auth/endUser";

const MAX_SAVED_SEARCHES = 10;

/**
 * GET /api/buyer/saved-searches
 * List all saved searches for the current buyer.
 */
export async function GET(): Promise<Response> {
  const user = await getAuthUser();
  if (!user || !canUseFavoritesAndSavedSearches(user)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const searches = await SavedSearch.find({ buyerId: user._id })
    .sort({ createdAt: -1 })
    .lean();

  return Response.json({ searches });
}

/**
 * POST /api/buyer/saved-searches
 * Create a new saved search (max 10 per buyer).
 * Body: { name: string, filters: ISavedSearchFilters, alertEnabled?: boolean }
 */
export async function POST(req: Request): Promise<Response> {
  const user = await getAuthUser();
  if (!user || !canUseFavoritesAndSavedSearches(user)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { name?: string; filters?: ISavedSearchFilters; alertEnabled?: boolean };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { name, filters = {}, alertEnabled = true } = body;

  if (!name || typeof name !== "string" || !name.trim()) {
    return Response.json({ error: "Name is required" }, { status: 400 });
  }

  await connectDB();

  const count = await SavedSearch.countDocuments({ buyerId: user._id });
  if (count >= MAX_SAVED_SEARCHES) {
    return Response.json(
      { error: `Maximum ${MAX_SAVED_SEARCHES} saved searches allowed. Delete one to add more.` },
      { status: 400 }
    );
  }

  const search = await SavedSearch.create({
    buyerId: user._id,
    name: name.trim(),
    filters,
    alertEnabled,
  });

  return Response.json({ search, message: "Saved search created" }, { status: 201 });
}
