/**
 * GET /api/admin/analytics/leads
 * Per-agent lead counts grouped by eventType — admin only
 */

import { connectDB } from "@/lib/db";
import { isAnyAdmin } from "@/lib/adminAuth";
import ContactSubmission from "@/lib/models/ContactSubmission";

export async function GET(): Promise<Response> {
  const isAdmin = await isAnyAdmin();
  if (!isAdmin) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }

  await connectDB();

  const leads = await ContactSubmission.aggregate([
    {
      $match: {
        agentId: { $exists: true, $ne: null },
        eventType: {
          $in: [
            "contact_form",
            "whatsapp_click",
            "phone_click",
            "email_click",
          ],
        },
      },
    },
    {
      $group: {
        _id: { agentId: "$agentId", eventType: "$eventType" },
        count: { $sum: 1 },
        latest: { $max: "$createdAt" },
      },
    },
    {
      $group: {
        _id: "$_id.agentId",
        events: {
          $push: {
            eventType: "$_id.eventType",
            count: "$count",
            latest: "$latest",
          },
        },
        totalLeads: { $sum: "$count" },
      },
    },
    {
      $lookup: {
        from: "users",
        let: { agentId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$_id", "$$agentId"] } } },
          { $project: { name: 1, email: 1, phone: 1 } },
        ],
        as: "agent",
      },
    },
    { $unwind: { path: "$agent", preserveNullAndEmptyArrays: true } },
    { $sort: { totalLeads: -1 } },
  ]);

  return Response.json({ success: true, leads });
}
