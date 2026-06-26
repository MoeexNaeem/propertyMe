import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { isAnyAdmin } from "@/lib/adminAuth";
import { buyersToCSV, generateFilename, BuyerExportData } from "@/lib/csv-export";

/**
 * GET /api/admin/buyers/export
 * Export all buyers to CSV format
 * Only admins can export
 */
export async function GET(req: Request): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can export buyers." },
        { status: 403 }
      );
    }

    await connectDB();

    // Fetch all buyers
    const buyers = await User.find({ role: "buyer" })
      .select("_id name email phone buyerProfile createdAt")
      .sort({ createdAt: -1 });

    // Transform to export format
    const buyerExportData: BuyerExportData[] = buyers.map((buyer) => ({
      id: buyer._id.toString(),
      name: buyer.name,
      email: buyer.email,
      phone: buyer.phone || "",
      minBudget: buyer.buyerProfile?.minBudget
        ? `$${buyer.buyerProfile.minBudget.toLocaleString()}`
        : "",
      maxBudget: buyer.buyerProfile?.maxBudget
        ? `$${buyer.buyerProfile.maxBudget.toLocaleString()}`
        : "",
      interests: buyer.buyerProfile?.interests?.join("; ") || "",
      preferredDistricts: buyer.buyerProfile?.preferredDistricts?.join("; ") || "",
      preferredPropertyTypes: buyer.buyerProfile?.preferredPropertyTypes?.join("; ") || "",
      createdAt: buyer.createdAt?.toISOString() || "",
    }));

    // Generate CSV
    const csvContent = buyersToCSV(buyerExportData);

    // Return as downloadable file
    const filename = generateFilename("buyers");

    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err: unknown) {
    console.error("Export buyers error:", err);
    return Response.json(
      {
        error: "Failed to export buyers",
      },
      { status: 500 }
    );
  }
}
