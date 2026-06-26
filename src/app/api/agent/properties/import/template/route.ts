import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getAuthUser } from "@/lib/getAuthUser";
import {
  PROPERTY_IMPORT_TEMPLATE_HEADERS,
  PROPERTY_IMPORT_TEMPLATE_GUIDE_ROW,
} from "@/lib/propertyExcelImport";

export async function GET(): Promise<Response> {
  const user = await getAuthUser();
  if (!user || user.role !== "agent") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sheet = XLSX.utils.aoa_to_sheet([
    [...PROPERTY_IMPORT_TEMPLATE_HEADERS],
    [...PROPERTY_IMPORT_TEMPLATE_GUIDE_ROW],
  ]);
  sheet["!cols"] = PROPERTY_IMPORT_TEMPLATE_HEADERS.map(() => ({ wch: 42 }));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "listings");

  const buffer = XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="property-listings-import-template.xlsx"',
    },
  });
}
