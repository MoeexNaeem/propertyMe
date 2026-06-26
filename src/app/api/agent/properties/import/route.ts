import { NextResponse } from "next/server";
import mongoose from "mongoose";
import * as XLSX from "xlsx";
import { connectDB } from "@/lib/db";
import Property, { PropertyStatus } from "@/lib/models/Property";
import User from "@/lib/models/User";
import { getAuthUser } from "@/lib/getAuthUser";
import { enrichPropertyLocationIntel } from "@/lib/locationIntel/enrichPropertyLocationIntel";
import { getPlanLimit } from "@/lib/planLimits";
import type { IUserDocument } from "@/lib/models/User";
import {
  parseAndValidateImportRow,
  getImportRowValidationErrors,
  validateImportTemplateHeaders,
  isTemplateGuideRow,
  PROPERTY_IMPORT_TEMPLATE_HEADERS,
} from "@/lib/propertyExcelImport";
import { normalizeCobrokeFields } from "@/lib/normalizeCobrokeFields";

const MAX_IMPORT_ROWS = 1000;

export async function POST(req: Request): Promise<Response> {
  try {
    await connectDB();

    const user = await getAuthUser();
    if (!user || user.role !== "agent") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId =
      user._id instanceof mongoose.Types.ObjectId
        ? user._id
        : new mongoose.Types.ObjectId(String(user._id));

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Missing file" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(buffer, { type: "buffer" });
    } catch {
      return NextResponse.json(
        { error: "Could not read Excel file" },
        { status: 400 }
      );
    }

    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return NextResponse.json({ error: "Empty workbook" }, { status: 400 });
    }

    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<(string | number | null | undefined)[]>(
      sheet,
      { header: 1, defval: "", raw: false }
    ) as unknown[][];

    if (rows.length === 0) {
      return NextResponse.json({ error: "Empty sheet" }, { status: 400 });
    }

    const headerRow = (rows[0] as unknown[]).map((c) =>
      c === undefined || c === null ? "" : String(c).trim()
    );

    if (!validateImportTemplateHeaders(headerRow)) {
      return NextResponse.json(
        {
          error:
            "Invalid template. Download the provided template and keep row 1 unchanged (column order and names must match exactly).",
        },
        { status: 400 }
      );
    }

    const dataStartIndex =
      rows.length > 1 && isTemplateGuideRow(rows[1] as unknown[]) ? 2 : 1;

    const dataRows = rows
      .slice(dataStartIndex)
      .filter((r) =>
        (r as unknown[]).some(
          (cell) => cell !== undefined && cell !== null && String(cell).trim() !== ""
        )
      );

    if (dataRows.length > MAX_IMPORT_ROWS) {
      return NextResponse.json(
        {
          error: `Too many rows. Maximum is ${MAX_IMPORT_ROWS} data rows.`,
        },
        { status: 400 }
      );
    }

    const agentDoc = (await User.findById(userId).select("plan")) as IUserDocument | null;
    const plan = agentDoc?.plan ?? "starter";
    const limit = await getPlanLimit(plan);

    let imported = 0;
    let skipped = 0;
    const rowErrors: { row: number; errors: string[] }[] = [];
    const now = new Date();

    let listingCount = Number.isFinite(limit)
      ? await Property.countDocuments({
          agentId: userId,
          isDeleted: { $ne: true },
        } as unknown as Record<string, unknown>)
      : 0;

    for (let rowIndex = 0; rowIndex < dataRows.length; rowIndex++) {
      const rawRow = dataRows[rowIndex];
      const cells = rawRow as unknown[];
      const padded: unknown[] = [];
      for (let i = 0; i < PROPERTY_IMPORT_TEMPLATE_HEADERS.length; i++) {
        padded[i] = cells[i];
      }

      const validated = parseAndValidateImportRow(padded);
      if (!validated) {
        skipped++;
        const validationErrors = getImportRowValidationErrors(padded);
        if (validationErrors.length > 0) {
          rowErrors.push({
            row: dataStartIndex + rowIndex + 1,
            errors: validationErrors,
          });
        }
        continue;
      }

      if (Number.isFinite(limit) && listingCount >= (limit as number)) {
        skipped++;
        continue;
      }

      try {
        const created = await Property.create(
          normalizeCobrokeFields({
            propertyTitle: validated.propertyTitle,
            price: validated.price,
            bedrooms: validated.bedrooms,
            bathrooms: validated.bathrooms,
            landSize: validated.landSize,
            propertyType: validated.propertyType,
            condition: validated.condition,
            tenure: validated.tenure,
            facing: validated.facing,
            nearMrt: validated.nearMrt,
            district: validated.district,
            location: validated.location,
            houseNumber: validated.houseNumber,
            streetName: validated.streetName,
            postalCode: validated.postalCode,
            unitNumber: validated.unitNumber,
            amenities: validated.amenities,
            images: validated.images.map((i) => i.url),
            openToCobroke: validated.openToCobroke,
            description: validated.description,
            agentId: userId,
            status: PropertyStatus.PENDING,
            excelImportedBy: userId,
            excelImportedAt: now,
          }) as Parameters<typeof Property.create>[0]
        );

        imported++;
        listingCount++;

        try {
          const intel = await enrichPropertyLocationIntel({
            postalCode: validated.postalCode,
            houseNumber: validated.houseNumber,
            streetName: validated.streetName,
          });
          await Property.findByIdAndUpdate(created._id, {
            $set: intel as unknown as Record<string, unknown>,
          });
        } catch (intelErr) {
          console.error("Location intel (import):", intelErr);
        }
      } catch (createErr) {
        console.error("Import row create error:", createErr);
        skipped++;
      }
    }

    if (imported === 0 && skipped > 0) {
      const preview = rowErrors
        .slice(0, 3)
        .map(
          (entry) =>
            `Row ${entry.row}: ${entry.errors.slice(0, 3).join("; ")}`
        )
        .join(" | ");

      return NextResponse.json(
        {
          error: `No listings were imported. ${skipped} row(s) had validation errors.${preview ? ` ${preview}` : ""}`,
          imported,
          skipped,
          total_rows: dataRows.length,
          row_errors: rowErrors,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      imported,
      skipped,
      total_rows: dataRows.length,
      ...(rowErrors.length > 0 ? { row_errors: rowErrors } : {}),
    });
  } catch (err: unknown) {
    console.error("Import properties error:", err);
    return NextResponse.json(
      { error: "Failed to import properties" },
      { status: 500 }
    );
  }
}
