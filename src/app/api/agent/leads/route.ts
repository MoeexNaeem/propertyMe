import { connectDB } from "@/lib/db";
import ContactSubmission from "@/lib/models/ContactSubmission";
import { getAuthUser } from "@/lib/getAuthUser";

/**
 * GET /api/agent/leads
 * Lead / click activity for the logged-in agent.
 */
export async function GET(req: Request): Promise<Response> {
  const user = await getAuthUser(req);
  if (!user || user.role !== "agent") {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const url = new URL(req.url);
  const limit = Math.min(Number(url.searchParams.get("limit") ?? "30") || 30, 100);

  const [recent, counts] = await Promise.all([
    ContactSubmission.find({ agentId: user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate({ path: "propertyId", select: "propertyTitle" })
      .lean(),
    ContactSubmission.aggregate([
      { $match: { agentId: user._id } },
      { $group: { _id: "$eventType", count: { $sum: 1 } } },
    ]),
  ]);

  const summary = {
    whatsapp: 0,
    phone: 0,
    email: 0,
    contactForm: 0,
    total: 0,
  };

  for (const row of counts) {
    const n = row.count as number;
    summary.total += n;
    if (row._id === "whatsapp_click") summary.whatsapp = n;
    else if (row._id === "phone_click") summary.phone = n;
    else if (row._id === "email_click") summary.email = n;
    else if (row._id === "contact_form") summary.contactForm = n;
  }

  return Response.json({ summary, recent });
}
