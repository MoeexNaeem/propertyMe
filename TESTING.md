# Manual testing checklist

This file groups **labeled test areas** for manual QA. Complete the sections that apply to your change.

---

## Test area A — CEA verification (agent signup)

This section confirms **CEA public-register checks for agents** end-to-end.

**Status:** CEA dataset import + signup verification are **working** when `CEA_DATASET_PATH` points at a valid data.gov.sg-style CSV and the server has been restarted after env changes.

### A.1 Prerequisites (must pass before other Area A tests)

1. **MongoDB** is running and `MONGO_URI` in `.env` is correct.
2. **CEA CSV** is present at `Property-portal/dataset/CEA.csv` with headers: `salesperson_name`, `registration_no` (optional: `registration_start_date`, `registration_end_date`, `estate_agent_name`, `estate_agent_license_no`). Official source: [data.gov.sg — CEA Salesperson Information](https://data.gov.sg/datasets/d_07c63be0f37e6e59c07a4ddc2fd87fcb/view).
3. **Environment variable** (optional) is exactly `CEA_DATASET_PATH` (not `CEA_DATA_PATH`). Set to `./dataset/CEA.csv` or an absolute path; leave unset to auto-detect `dataset/CEA.csv` under the app root.
4. **Next.js process** was restarted after editing `.env` so `process.env.CEA_DATASET_PATH` is loaded.
5. **Default path (no env):** If `CEA_DATASET_PATH` is unset, the app resolves `dataset/CEA.csv` relative to `process.cwd()` (typically `Property-portal/dataset/CEA.csv` locally, `/app/dataset/CEA.csv` in Docker). That file must exist or you will see `ENOENT`.

### A.2 Core behaviour (test cases)

Run these against `POST /api/agent/signup` or the **agent** flow on `/signup` (agent selected).

| ID | Test case | Steps | Expected result |
|----|-----------|--------|-----------------|
| **A-1** | **Happy path — matched** | Sign up with `name` and `ceaRegistrationNumber` that match one row in the CSV (same reg no; name normalizes to the same value as `salesperson_name` per `normalizeName` in `src/lib/cea/ceaDataset.ts`). | HTTP 200; JSON includes `ceaDatasetCheckStatus: "matched"`. User document has `ceaDatasetCheckStatus` `matched` and `ceaDatasetError` null/absent. |
| **A-2** | **Registration not in file** | Use a CEA number that does not exist in the CSV. | `ceaDatasetCheckStatus: "not_found"`. Account still created; admin can see status. |
| **A-3** | **Name mismatch** | Correct `registration_no` from CSV but **wrong** full name vs `salesperson_name`. | `ceaDatasetCheckStatus: "name_mismatch"`; `ceaDatasetMatchedName` should show register name. |
| **A-4** | **Expired registration** | Use a row where `registration_end_date` is in the past (if your snapshot contains such rows). | `ceaDatasetCheckStatus: "expired"`. |
| **A-5** | **Missing CSV / bad path** | Point `CEA_DATASET_PATH` to a non-existent file or remove `Property-portal/dataset/CEA.csv`. | `ceaDatasetCheckStatus: "error"`; `ceaDatasetError` contains `ENOENT` or similar. Fix path and **new** signups recover; see **A.4** (known gaps). |
| **A-6** | **Dataset re-import** | Replace CSV with a different file (or update content so SHA-256 changes). Sign up again. | `importCeaDatasetIfNeeded` re-imports when hash changes; new checks use new data (`CeaDatasetMeta` + `CeaRegisterEntry`). |
| **A-7** | **Admin visibility** | Log in as admin; open **Verify agents** (`/admin/verifyAgents`). | Pending agents show CEA badge: matched / not found / name mismatch / expired / error / not checked, plus optional error text and dataset name hint. |
| **A-8** | **CEA format validation** | Client/server may validate format via `isValidCEANumber` (`/^R\d{6,7}$/i` in `src/lib/validation.ts`). Note: official register includes IDs like `P015022G`, `R015018I` — if signup rejects them, that is a separate product/validation issue, not the dataset importer. | Behaviour matches current validation rules on signup. |

### A.3 Code references (Area A)

- **Signup hook:** `src/app/api/agent/signup/route.ts` — calls `verifyAgentAgainstCeaDataset`, persists `ceaDataset*` fields.
- **Import + match:** `src/lib/cea/ceaDataset.ts`, `src/lib/cea/ceaDatasetPath.ts` — `importCeaDatasetIfNeeded`, `verifyAgentAgainstCeaDataset`, path resolution for `Property-portal/dataset/CEA.csv`.
- **Models:** `src/lib/models/CeaRegisterEntry.ts`, `CeaDatasetMeta.ts`, `User.ts` (`ceaDatasetCheckStatus`, etc.).
- **Admin UI:** `src/app/(admin)/admin/verifyAgents/page.tsx`.

### A.4 Known gaps / follow-ups (Area A)

1. **Phone number** is **not** compared to the CEA CSV; only **full name + registration number** (+ expiry) are checked.
2. **No admin “Re-run CEA check” button** — verification runs at **agent signup only**. Users who signed up during a misconfiguration keep stored `error` until the document is updated manually, via a future API, or they re-register (not ideal).
3. **Public CSV path** — If the CSV lives under `public/`, it may be downloadable via HTTP; prefer a path outside `public/` and set `CEA_DATASET_PATH` accordingly in production.

### A.5 Quick smoke test (Area A)

1. Ensure `Property-portal/dataset/CEA.csv` exists (or set `CEA_DATASET_PATH=./dataset/CEA.csv`).
2. Restart `npm run dev`.
3. Pick any line from the CSV; sign up as agent with that `registration_no` and **exact** `salesperson_name` (allowing normalisation: case, punctuation).
4. Confirm response `ceaDatasetCheckStatus === "matched"` and admin **Verify agents** shows **CEA matched**.

### A.6 Sign-off (Area A)

- [ ] Prerequisites (**A.1**) satisfied.
- [ ] At least **A-1**, **A-2**, **A-3**, and **A-5** observed in your environment.
- [ ] Admin view (**A-7**) shows correct badges.

When the above are checked, **CEA verification is working as implemented** for this codebase.

---

## Test area B — Agent property listing: property type, unit number, and address labels

Category is derived from the selected **property type** (`getPropertyTypeCategory` in `src/lib/validation.ts`). **Condo** and **HDB** types show extra fields and different labels than **landed**.

### B.1 Prerequisites

1. Log in as an **agent** with permission to create/edit listings.
2. Dev server running (e.g. `npm run dev`).

### B.2 Core behaviour (test cases)

| ID | Test case | Steps | Expected result |
|----|-----------|--------|-----------------|
| **B-1** | **Default landed (new listing)** | Open `/agent/properties/new`. | Default property type is **landed** (e.g. Terraced House). **Unit No.** field is **hidden**. Size label is **Land Size (sqft)**. Address first column is **House Number** (not Block). |
| **B-2** | **Condo shows unit + non-landed labels** | Change **Property type** to a condo type (e.g. **Condominium**). | **Unit No.*** appears. Size label is **Floor Size (sqft)**. **Block Number** label (same `houseNumber` field) with non-landed placeholder. |
| **B-3** | **HDB shows unit + non-landed labels** | Change **Property type** to an HDB type (e.g. **4A**). | Same as **B-2** (unit visible, floor size, block number). |
| **B-4** | **Switch back to landed** | From condo/HDB, select a **landed** type again. | **Unit No.** hidden. If you had entered a unit, it should be **cleared** when category is landed. Land size + House Number labels return. |
| **B-5** | **Server requires unit for condo/HDB** | Submit/create with condo or HDB and **empty** Unit No. (fill other required fields). | API rejects or returns validation error requiring unit (see `src/app/api/agent/properties/route.ts`). |
| **B-6** | **Edit listing parity** | Open `/agent/properties/[id]/edit` for an existing listing. | Toggling property type matches **B-1**–**B-4** behaviour; update path validates unit in `src/app/api/agent/properties/[id]/route.ts`. |
| **B-7** | **Co-broke badge visibility by auth role** | Create/open a co-broke listing (`openToCobroke = true`), then view as logged-in agent and logged-out user. | Badge is visible for logged-in **agent** profile and hidden for logged-out/non-agent views. |

### B.3 Code references (Area B)

- **New listing UI:** `src/app/(agent)/agent/properties/new/page.tsx`
- **Edit listing UI:** `src/app/(agent)/agent/properties/[id]/edit/page.tsx`
- **Category mapping:** `src/lib/validation.ts` — `getPropertyTypeCategory`
- **Create API:** `src/app/api/agent/properties/route.ts`
- **Update API:** `src/app/api/agent/properties/[id]/route.ts`

### B.4 Sign-off (Area B)

- [ ] **B-1**–**B-4** observed on **new** listing form.
- [ ] **B-5** observed (submit blocked or error without unit when type is condo/HDB).
- [ ] **B-6** observed on **edit** form.
- [x] **B-7** observed — co-broke badge shows for logged-in agent and disappears for logged-out/non-agent views.

---

## Test area C — Listings co-broke, share links, and MRT walk (location intel)

This section records **co-broke** behaviour, **shared links** with optional **hidden listing agent**, and **walk time to nearest MRT** on the listings grid. Status below was **manually verified** (agent login, `GET /api/agent/properties`, `/listings`, `/properties/[id]`, Network tab).

### C.1 Working as implemented (manually verified)

| Item | Behaviour | How we verified |
|------|-----------|-----------------|
| **Co-broke pill on `/listings`** | Shown only when `user.role === "agent"` and `openToCobroke === true` (`PropertyCard.tsx`). | Logged in as agent; listing with `openToCobroke: true` shows blue **Co‑Broke** on card; `false` does not. Guest/buyer: no pill; API omits `openToCobroke` for non-agents (`GET` in `src/app/api/agent/properties/route.ts`). |
| **Co-broke on property detail** | Badge **“Open to Co-broke”** next to price when `user && !isBuyer && openToCobroke` (`src/app/(public)/properties/[id]/page.tsx`). Not in the Agent sidebar. | Same listing: agent sees badge when flag true; guest/buyer path hides badge (note: public `GET /api/properties/[id]` still returns the field; UI gates display). |
| **Share link + hide listing agent** | **Sharing agent only** (not listing owner): on `/properties/[id]` for another agent’s co-broke listing, use **Copy co-broke share link** with optional **Hide listing agent’s details** (default on). `POST /api/agent/properties/[id]/share-link` stores `hideListingAgent` on `PropertyShareLink`. Opening `/properties/[id]?t=<token>` sets `listingAgentHidden: true` and **removes the Agent Details sidebar** when hide is on (`src/app/api/properties/[id]/route.ts`). | Agent 1 enables co-broke; Agent 2 opens listing, copies link; buyer opens link — no agent card when hide checked. |
| **MRT walk line on `/listings` (when data exists)** | Between title and district: `{walkingMinutesToNearestMrt} mins walk to {nearMrt}` when minutes **> 0** and `nearMrt` set. | **Not observed end-to-end in dev** until `walkingMinutesToNearestMrt` is populated (see **C.2**); UI logic is present in `PropertyCard.tsx`. |

### C.2 Not working / blocked — reasons (manually verified)

These depend on **location intelligence** (`enrichPropertyLocationIntel` and OneMap). When intel is skipped, API payloads show e.g. `locationIntelStatus: "skipped"` and `locationIntelError` (observed: **`ONEMAP_ACCESS_TOKEN not set`**).

| Item | Symptom | Reason |
|------|---------|--------|
| **Walk time / walking distance on listings** | No line under title; `walkingMinutesToNearestMrt` absent or not **> 0** in `GET /api/agent/properties`. | Intel skipped or failed; **OneMap access token not configured** (or other intel errors). Minutes are not computed or persisted. |
| **Walk block on property detail** | No “~X min walk …” paragraph under **Nearest MRT**. | Same: `walkingMinutesToNearestMrt` is `null` / missing when intel does not run successfully. |
| **Schools (1 km / 2 km), malls, hawker centres** | Empty arrays in API (`schoolsWithin1km`, etc.). | Same pipeline; no successful geospatial enrichment without working map/token flow. |
| **Landed zoning (URA)** | Zoning block absent on detail page. | Same location intel path; not populated when intel is skipped. |

**Remediation (for QA):** Set `ONEMAP_ACCESS_TOKEN` in `.env` per project docs, restart the dev server, create or **update** a property so `enrichPropertyLocationIntel` runs again; confirm `locationIntelStatus` is **`ok`** and `walkingMinutesToNearestMrt` appears in API responses, then re-check `/listings` and `/properties/[id]`.

### C.3 Code references (Area C)

- **Listings grid + fetch:** `src/components/ListingsClient.tsx`, `src/components/PropertyCard.tsx`
- **List API + co-broke field stripping:** `src/app/api/agent/properties/route.ts`
- **Property detail:** `src/app/(public)/properties/[id]/page.tsx`
- **Public property + share token:** `src/app/api/properties/[id]/route.ts`
- **Share link creation:** `src/app/api/agent/properties/[id]/share-link/route.ts`
- **Intel:** `src/lib/locationIntel/enrichPropertyLocationIntel.ts`, `src/lib/services/onemap.ts`

### C.4 Sign-off (Area C)

- [x] Co-broke visibility on `/listings` and detail (agent vs guest/buyer) **manually verified** where applicable.
- [x] Walk time and other intel-backed fields **confirmed blocked** when `ONEMAP_ACCESS_TOKEN` is unset / intel skipped; reason documented above.
- [ ] After OneMap is configured: re-run **C.2** remediation and confirm MRT walk line and intel arrays populate.

---

## Test area D — Buyer leads click-through tracking

This measures **lead-style interactions** (WhatsApp / phone / email clicks and contact form submissions), stored for **per-agent** analytics and **per-property** counters where applicable.

### D.1 Proof of working (manually verified)

**Scenario:** Logged in as admin (or any user); opened a **property detail** page (`/properties/[id]`); clicked **Contact Agent** (WhatsApp).

**Observed in admin — Submission Details:**

| Field | Observed value | Meaning |
|-------|----------------|---------|
| **Full name** | `Click Event` | Placeholder used by `POST /api/track` (not a human contact form). |
| **Email** | `tracking@example.com` | Same — synthetic row for click events. |
| **Message** | `whatsapp_click from property_detail` | Confirms `eventType` + `source` from `src/app/api/track/route.ts`. |
| **Interest** | Other inquiry | Matches `ContactInterest.OTHER` on tracked events. |

This confirms **`POST /api/track`** persists a **`ContactSubmission`** and the **admin contact-submissions** UI surfaces it. The same pipeline increments **`whatsappClickCount`** on the **Property** when `propertyId` is sent (verify via `GET /api/agent/properties` or Mongo).

**Date verified (manual run):** 2026-05-10 (local; IP `::1` in submission metadata is consistent with localhost).

### D.2 How to re-run the smoke test

1. Open **`/properties/<id>`** for a listing with agent phone set.
2. DevTools → **Network** → click **Contact Agent** (WhatsApp). Confirm **`POST /api/track`** returns **201**.
3. Admin → **contact submissions** → open the newest row; expect **D.1** shape, or run **`npx ts-node scripts/check-tracking.ts`** (if configured) to list recent events.

Repeat for **phone** and **mailto** links on the same page (`phone_click`, `email_click`). Submit the **contact form** (`/contact` or equivalent) with optional `agentId` / `propertyId` to verify **`eventType: contact_form`** rows (real name/email, not `Click Event`).

### D.3 Coverage notes (not all surfaces identical)

| Surface | WhatsApp | Phone | Email | Notes |
|---------|----------|-------|-------|--------|
| **Property detail** | Tracked | Tracked | Tracked | `source: property_detail`; property counters increment when `propertyId` present. |
| **Agent card** (`AgentCard`) | Tracked | — | **Not wired** | Email is plain `mailto:` with no `/api/track` onClick (gap if you need parity). |
| **Contact form** | N/A | N/A | N/A | `POST /api/contact-submissions`; `eventType: contact_form`; **`contactFormCount`** on property when `propertyId` set. |

**Per-agent dashboards:** Admin aggregates via **`GET /api/admin/analytics/leads`** and agent detail **`/admin/agents/[id]`** (lead activity). Rows need **`agentId`** on `ContactSubmission` to appear in those totals.

### D.4 Code references (Area D)

- **Click tracking:** `src/app/api/track/route.ts`
- **Contact form:** `src/app/api/contact-submissions/route.ts`
- **Admin lead aggregation:** `src/app/api/admin/analytics/leads/route.ts`
- **Property detail clicks:** `src/app/(public)/properties/[id]/page.tsx` — `trackClick`
- **Agent card WhatsApp:** `src/components/agents/AgentCard.tsx`
- **DB helper script:** `scripts/check-tracking.ts`

### D.5 Sign-off (Area D)

- [x] **WhatsApp** from **property detail** → `ContactSubmission` visible in admin with **`whatsapp_click from property_detail`** (**D.1** proof).
- [ ] **Phone** / **email** clicks on property detail observed end-to-end (optional repeat of **D.2**).
- [ ] **Contact form** submission observed with real fields and `contact_form` (optional).
- [ ] **Admin** per-agent lead counts checked for an agent with known clicks (**optional**).

---

## Combined sign-off (optional)

- [ ] **Area A** — CEA verification (**A.6**).
- [ ] **Area B** — Property type conditional fields (**B.4**).
- [ ] **Area C** — Co-broke, share links, MRT walk / location intel (**C.4**).
- [ ] **Area D** — Buyer leads click-through tracking (**D.5**).
