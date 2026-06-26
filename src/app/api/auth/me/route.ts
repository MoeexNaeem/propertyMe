import { getAuthUser } from "@/lib/getAuthUser";

export async function GET(): Promise<Response> {
  try {
    const user = await getAuthUser();

    if (!user) {
      return Response.json(
        { error: "Unauthorized" },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
            "Pragma": "no-cache",
            "Expires": "0",
          },
        }
      );
    }

    return Response.json(
      {
        _id: user._id,
        name: user.name,
        email: user.email,
        // TYPE FIX: Use optional chaining for properties that may not exist on all user types
        phone: ("phone" in user) ? user.phone : undefined,
        designation: ("designation" in user) ? user.designation : undefined,
        profileImage:
          ("profileImage" in user) && typeof user.profileImage === "string"
            ? user.profileImage
            : ("profileImage" in user) ? user.profileImage?.url || null : null,
        role: user.role,
        adminRole: user.adminRole || null,
        adminStatus: ("adminStatus" in user) ? user.adminStatus || null : null,
        isVerified: user.isVerified,
        createdAt: ("createdAt" in user) ? user.createdAt : undefined,
        // Subscription fields (agent-only) — required by /agent/billing
        plan: ("plan" in user) ? user.plan ?? null : null,
        subscriptionStatus: ("subscriptionStatus" in user) ? user.subscriptionStatus ?? null : null,
        currentPeriodEnd: ("currentPeriodEnd" in user) ? user.currentPeriodEnd ?? null : null,
        cancelAtPeriodEnd: ("cancelAtPeriodEnd" in user) ? user.cancelAtPeriodEnd ?? false : false,
        stripeCustomerId: ("stripeCustomerId" in user) ? user.stripeCustomerId ?? null : null,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          "Pragma": "no-cache",
          "Expires": "0",
        },
      }
    );
  } catch (err: unknown) {
    console.error("Auth check error:", err);
    return Response.json(
      { error: "Failed to fetch user" },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          "Pragma": "no-cache",
          "Expires": "0",
        },
      }
    );
  }
}