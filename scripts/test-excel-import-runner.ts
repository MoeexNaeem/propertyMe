import * as XLSX from "xlsx";
import {
  PROPERTY_IMPORT_TEMPLATE_HEADERS,
  PROPERTY_IMPORT_TEMPLATE_GUIDE_ROW,
  parseAndValidateImportRow,
  parseImportImageUrls,
  validateImportTemplateHeaders,
  isTemplateGuideRow,
} from "../src/lib/propertyExcelImport";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

const sampleRow = [
  "2 Storey Semi-D",
  "10000000",
  "5",
  "5",
  "4000",
  "Semi-Detached House",
  "Brand New",
  "99-year Leasehold",
  "South",
  "NS17/CC15 Bishan MRT",
  "D20 Ang Mo Kio / Bishan / Thomson",
  "Lauw and sons",
  "80",
  "Clover avenue",
  "579352",
  "",
  "Granny Room",
  "", // blank images — must not skip row
  "false",
  "Imported via test",
];

function runUnitTests(): void {
  assert(parseImportImageUrls("")?.length === 0, "blank images should be []");
  assert(
    parseImportImageUrls("not-a-url|C:\\photos\\x.jpg")?.length === 0,
    "invalid image tokens should be ignored"
  );
  assert(
    parseImportImageUrls("https://example.com/a.jpg|bad")?.length === 1,
    "valid https URL should be kept"
  );

  const validated = parseAndValidateImportRow(sampleRow);
  assert(validated !== null, "sample row with blank image_urls must validate");
  assert(validated!.images.length === 0, "blank image_urls → no images");

  const withBadImages = [...sampleRow];
  withBadImages[17] = "photo.jpg|local/path";
  const validatedBad = parseAndValidateImportRow(withBadImages);
  assert(
    validatedBad !== null,
    "row with non-URL image placeholders must not be skipped"
  );
  assert(validatedBad!.images.length === 0, "non-URL placeholders produce no images");

  const headersOk = validateImportTemplateHeaders([...PROPERTY_IMPORT_TEMPLATE_HEADERS]);
  assert(headersOk, "template headers must validate");
  assert(isTemplateGuideRow([...PROPERTY_IMPORT_TEMPLATE_GUIDE_ROW]), "guide row detect");
}

function runWorkbookTests(): void {
  const sheet = XLSX.utils.aoa_to_sheet([
    [...PROPERTY_IMPORT_TEMPLATE_HEADERS],
    [...PROPERTY_IMPORT_TEMPLATE_GUIDE_ROW],
    sampleRow,
    [...sampleRow].map((c, i) => (i === 0 ? "Second Listing" : c)),
    [...sampleRow].map((c, i) => (i === 0 ? "Third Listing" : c)),
  ]);

  const rows = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, {
    header: 1,
    defval: "",
    raw: false,
  }) as unknown[][];

  const headerRow = rows[0].map((c) => String(c ?? "").trim());
  assert(validateImportTemplateHeaders(headerRow), "workbook header row");

  const dataStart = isTemplateGuideRow(rows[1] as unknown[]) ? 2 : 1;
  let imported = 0;
  let skipped = 0;

  for (const rawRow of rows.slice(dataStart)) {
    const padded: unknown[] = [];
    for (let i = 0; i < PROPERTY_IMPORT_TEMPLATE_HEADERS.length; i++) {
      padded[i] = (rawRow as unknown[])[i];
    }
    if (parseAndValidateImportRow(padded)) imported++;
    else skipped++;
  }

  assert(imported === 3, `expected 3 imported rows, got ${imported}`);
  assert(skipped === 0, `expected 0 skipped rows, got ${skipped}`);
}

runUnitTests();
runWorkbookTests();
console.log("Excel import tests passed (blank/invalid image_urls do not skip rows).");
