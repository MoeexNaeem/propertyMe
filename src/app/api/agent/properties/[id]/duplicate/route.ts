import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Property from "@/lib/models/Property";
import User from "@/lib/models/User";
import { getAuthUser } from "@/lib/getAuthUser";
import { getPlanLimit } from "@/lib/planLimits";
import type { IUserDocument } from "@/lib/models/User";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    await connectDB();

    const user = await getAuthUser();
    if (!user || user.role !== "agent") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid property ID" }, { status: 400 });
    }

    const userId =
      user._id instanceof mongoose.Types.ObjectId
        ? user._id
        : new mongoose.Types.ObjectId(String(user._id));

    const source = await Property.findOne({
      _id: new mongoose.Types.ObjectId(id),
      agentId: userId,
    } as any);

    if (!source) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const agentDoc = (await User.findById(userId).select("plan")) as IUserDocument | null;
    const plan = agentDoc?.plan ?? "starter";
    const limit = await getPlanLimit(plan);

    if (Number.isFinite(limit)) {
      const existingCount = await Property.countDocuments({
        agentId: userId,
        isDeleted: { $ne: true },
      } as unknown as Record<string, unknown>);
      if (existingCount >= limit) {
        return NextResponse.json(
          {
            error: `Your ${plan} plan allows a maximum of ${limit} listing${limit === 1 ? "" : "s"}. Upgrade your plan to add more.`,
            upgradeRequired: true,
          },
          { status: 403 }
        );
      }
    }

    const plain = source.toObject({ virtuals: false });
    const origId = plain._id;

    const {
      _id: _dropId,
      createdAt: _c,
      updatedAt: _u,
      __v,
      excelImportedBy: _eib,
      excelImportedAt: _eia,
      duplicatedFrom: _df,
      duplicatedBy: _db,
      duplicatedAt: _da,
      ...rest
    } = plain;

    void _dropId;
    void _c;
    void _u;
    void __v;
    void _eib;
    void _eia;
    void _df;
    void _db;
    void _da;

    const duplicate = await Property.create({
      ...rest,
      duplicatedFrom: origId,
      duplicatedBy: userId,
      duplicatedAt: new Date(),
      viewCount: 0,
      whatsappClickCount: 0,
      phoneClickCount: 0,
      emailClickCount: 0,
      contactFormCount: 0,
    } as Parameters<typeof Property.create>[0]);

    return NextResponse.json(
      { success: true, propertyId: String(duplicate._id) },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("Duplicate property error:", err);
    return NextResponse.json(
      { error: "Failed to duplicate property" },
      { status: 500 }
    );
  }
}
