# Excel listing import

Agents can bulk-upload listings from the **My Listings** page using the downloadable Excel template (`GET /api/agent/properties/import/template`).

## Template columns

- **Row 1** — column headers (must match exactly; do not rename).
- **Row 2** — short description of each column: required/optional, data type, and accepted values. This row is **skipped automatically** on upload when it matches the downloaded template.
- **Row 3+** — your listing data (one row per property).

See `PROPERTY_IMPORT_TEMPLATE_HEADERS` and `PROPERTY_IMPORT_TEMPLATE_GUIDE_ROW` in `src/lib/propertyExcelImport.ts`.

## Co-broke field

| Column | Required | Description |
|--------|----------|-------------|
| `openToCobroke` | No | Whether other agents may co-broke and share this listing. Hide/show listing agent on share links is chosen by the **sharing agent** when they copy a co-broke link — not in this template. |

### Accepted boolean values (`openToCobroke`)

| Value | Result |
|-------|--------|
| `true`, `yes`, `y`, `1` | **true** — open to co-broke |
| `false`, `no`, `n`, `0` | **false** |
| *(blank cell)* | **false** (not co-broke) |

### Examples

| openToCobroke | Meaning |
|---------------|---------|
| `yes` | Other agents can generate co-broke share links for this listing. |
| `false` or blank | Not co-broke. |

## Other notes

- **`amenities`** — pipe-separated list, e.g. `Swimming Pool|Gym|24hr Security`.
- **`image_urls`** — optional pipe-separated absolute `http`/`https` URLs (max 10). Leave blank to create listings without photos; agents can upload images later via **Edit**. Invalid URL tokens in this column are ignored (they do not skip the row).
- **`nearMrt`** — must match a station name from the portal MRT/LRT list.
- Invalid rows are skipped and reported in the import response; valid rows are created as pending listings.
