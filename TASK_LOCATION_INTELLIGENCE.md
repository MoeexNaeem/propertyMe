# Task — Location Intelligence: URA Zoning, Schools, Malls, Food Centres + MRT Hardening
*Branch: `develop` | Date: May 6, 2026*

> Read this file fully before touching any code.
> Run `npm run type-check` after every phase. Stop on any failure.
> Read PHASE2_IMPLEMENTATION_MAP.md before starting — it may contain relevant context.

---

## Current State (verified — do not re-verify)

| Feature | Status |
|---|---|
| MRT walking distance | ✅ Working end-to-end — geocode → nearest MRT → walking minutes → stored + displayed |
| MRT token handling | ⚠️ Static env token only — no auto-refresh, expires ~3 days |
| MRT token expiry behavior | ⚠️ Missing token → `skipped`. Expired/invalid token → API errors → `failed` |
| MRT enrichment failure recovery | ⚠️ Logs and continues — no retry, no admin visibility |
| Landed zoning (URA) | ❌ Completely missing |
| Schools within 1km / 2km | ❌ Completely missing |
| Nearby malls | ❌ Completely missing |
| Nearby food / hawker centres | ❌ Completely missing |
| Admin location intel status | ❌ Not shown in verifyProperties UI |
| Manual retry from admin | ❌ Not implemented |

## Existing Fields on Property (already in schema)
```
geo: { lat, lng, source, geocodedAt }
walkingMinutesToNearestMrt
walkingDistanceToNearestMrtM
nearestMrtStationId
nearestMrtStationLabel
locationIntelStatus: "ok" | "skipped" | "failed"
locationIntelError
locationIntelComputedAt
postalCode
```

## Env Vars Already Used
```
ONEMAP_ACCESS_TOKEN     — static JWT, expires ~3 days, must be rotated manually
ONEMAP_API_EMAIL        — in .env.example, not yet used for auto-refresh
ONEMAP_API_PASSWORD     — in .env.example, not yet used for auto-refresh
```

---

## New Env Vars Needed

Add to `.env.local` and `.env.example`:
```env
# OneMap auto-refresh (replaces manual ONEMAP_ACCESS_TOKEN rotation)
# Already in .env.example — add actual values to .env.local
ONEMAP_API_EMAIL=your@email.com
ONEMAP_API_PASSWORD=yourpassword

# Singapore open data (for schools, malls, hawker centres)
# These are free public APIs — no key required for most
# Google Maps API (optional — for fallback POI)
GOOGLE_MAPS_SERVER_KEY=AIza...
```

---

## Architecture Overview

```
Property created/updated by agent
          ↓
enrichPropertyLocationIntel() (already exists)
          ↓
    ┌─────────────────────────────────┐
    │  Step 1: Geocode address        │ (already done)
    │  Step 2: MRT walking distance   │ (already done)
    │  Step 3: URA landed zoning      │ (NEW)
    │  Step 4: Schools 1km/2km        │ (NEW)
    │  Step 5: Malls nearby           │ (NEW)
    │  Step 6: Hawker centres nearby  │ (NEW)
    └─────────────────────────────────┘
          ↓
    All results saved to Property
          ↓
    Displayed on property detail page
```

---

## Data Sources

| Feature | Source | Method |
|---|---|---|
| Geocoding | OneMap `/api/common/elastic/search` | Already implemented |
| MRT walking | OneMap `/api/public/routingsvc/route` | Already implemented |
| OneMap token | OneMap `/api/auth/post/getToken` | Phase A (hardening) |
| URA/Landed zoning | data.gov.sg Master Plan GeoJSON | Point-in-polygon (Turf.js) |
| Schools | data.gov.sg `school-directory-and-information` | Haversine distance |
| Malls | OneMap Themes API — `SHOPPING_MALL` theme | Radius search |
| Hawker centres | data.gov.sg `hawker-centres` dataset | Haversine distance |

All Singapore government data sources are free and do not require API keys.

---

## Phase Plan

---

### Phase A — OneMap Token Auto-Refresh

**Problem:** `ONEMAP_ACCESS_TOKEN` is a static JWT that expires every ~3 days. When it expires, all location enrichment silently fails with `locationIntelStatus: "skipped"`.

**Fix:** Replace static token reading with auto-refresh using email/password.

**1. Install dependency:**
```bash
npm install node-cache
```
Used for in-memory token caching with TTL.

**2. Update `src/lib/services/onemap.ts`:**

Replace `getOneMapAccessToken()` with an async version that:
- Checks in-memory cache first (NodeCache with TTL of 23 hours)
- If cache miss → calls OneMap auth endpoint to get fresh token
- Stores fresh token in cache
- Returns token

```typescript
import NodeCache from "node-cache";

const tokenCache = new NodeCache({ stdTTL: 82800 }); // 23 hours
const CACHE_KEY = "onemap_token";

export async function getOneMapAccessToken(): Promise<string | null> {
  // 1. Check cache
  const cached = tokenCache.get(CACHE_KEY);
  if (cached) return cached;

  // 2. Check static env var (fallback for dev)
  const staticToken = process.env.ONEMAP_ACCESS_TOKEN?.trim();
  if (staticToken) {
    tokenCache.set(CACHE_KEY, staticToken);
    return staticToken;
  }

  // 3. Fetch fresh token from OneMap
  const email = process.env.ONEMAP_API_EMAIL;
  const password = process.env.ONEMAP_API_PASSWORD;
  if (!email || !password) return null;

  try {
    const res = await fetch("https://www.onemap.gov.sg/api/auth/post/getToken", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    const token = data?.access_token;
    if (!token) return null;
    tokenCache.set(CACHE_KEY, token);
    return token;
  } catch {
    return null;
  }
}
```

**3. Update `enrichPropertyLocationIntel.ts`:**

Change `getOneMapAccessToken()` call from sync to async:
```typescript
const token = await getOneMapAccessToken();
```

Update all downstream callers of `getOneMapAccessToken()` to use `await`.

**4. Update `src/app/api/admin/properties/[id]/route.ts`:**

Add a manual retry endpoint. In the existing PATCH handler, add a new action:

```typescript
if (action === "retry-intel") {
  // Re-run location enrichment for this property
  const intel = await enrichPropertyLocationIntel(property);
  await Property.findByIdAndUpdate(id, { $set: intel });
  return Response.json({ success: true, intel });
}
```

> **Note:** The current `PatchPropertyBody.action` type only accepts
> `"approve" | "reject" | "pending"`. When implementing Phase A,
> extend the union to include `"retry-intel"` before adding the
> handler logic. Failing to do this will cause a TypeScript error.

Run `npm run type-check`. Confirm PASSED before Phase B.

---

### Phase B — Schema Updates for New Location Fields

**File: `src/lib/models/Property.ts`**

**1. Read the file — find the location intel section**

**2. Add these new interfaces before `IProperty`:**

```typescript
export interface ISchoolPOI {
  name: string;
  distanceM: number;
  type?: string;
}

export interface IMallPOI {
  name: string;
  distanceM: number;
}

export interface IHawkerPOI {
  name: string;
  distanceM: number;
}
```

**3. Add to `IProperty` interface:**
```typescript
// URA Landed Zoning
landedZoningType?: string;
landedZoningPlanningArea?: string;
landedZoningSource?: string;
landedZoningComputedAt?: Date;

// Schools
schoolsWithin1km?: ISchoolPOI[];
schoolsWithin2km?: ISchoolPOI[];
schoolsComputedAt?: Date;

// Malls
nearbyMalls?: IMallPOI[];
mallsComputedAt?: Date;

// Hawker Centres
nearbyHawkerCentres?: IHawkerPOI[];
hawkerCentresComputedAt?: Date;
```

**4. Add to `PropertySchema`:**
```typescript
landedZoningType:          { type: String },
landedZoningPlanningArea:  { type: String },
landedZoningSource:        { type: String },
landedZoningComputedAt:    { type: Date },

schoolsWithin1km: [{
  name:      { type: String, required: true },
  distanceM: { type: Number, required: true },
  type:      { type: String },
}],
schoolsWithin2km: [{
  name:      { type: String, required: true },
  distanceM: { type: Number, required: true },
  type:      { type: String },
}],
schoolsComputedAt: { type: Date },

nearbyMalls: [{
  name:      { type: String, required: true },
  distanceM: { type: Number, required: true },
}],
mallsComputedAt: { type: Date },

nearbyHawkerCentres: [{
  name:      { type: String, required: true },
  distanceM: { type: Number, required: true },
}],
hawkerCentresComputedAt: { type: Date },
```

Run `npm run type-check`. Confirm PASSED before Phase C.

---

### Phase C — Install Turf.js + Load Static Datasets

**1. Install dependencies:**
```bash
npm install @turf/turf
```

**2. Create dataset directory:**
```
src/lib/locationIntel/datasets/
```

**3. Create `src/lib/locationIntel/datasets/README.md`:**
```markdown
# Singapore Location Datasets

## schools.json
Source: https://data.gov.sg/dataset/school-directory-and-information
Format: GeoJSON FeatureCollection
Fields used: name, address, lat, lng

## hawkers.json
Source: https://data.gov.sg/dataset/hawker-centres
Format: GeoJSON FeatureCollection
Fields used: name, lat, lng

## ura-master-plan.json
Source: https://data.gov.sg/dataset/master-plan-2019-land-use-layer
Format: GeoJSON FeatureCollection (polygons)
Fields used: LU_DESC (Land Use Description), PLN_AREA_N (Planning Area)

Download instructions:
1. Go to data.gov.sg
2. Search for the dataset name above
3. Download as GeoJSON
4. Place in this directory
5. Rename to match filename above

Note: datasets are gitignored due to file size.
Add to .gitignore: src/lib/locationIntel/datasets/*.json
```

**4. Add to `.gitignore`:**
```
src/lib/locationIntel/datasets/*.json
```

> **Note:** This line does not yet exist in `.gitignore`.
> Add it manually or confirm it is added in Phase C.

**5. Create `src/lib/locationIntel/loadDataset.ts`:**

```typescript
import path from "path";
import fs from "fs";

let schoolsCache: GeoJSON.FeatureCollection | null = null;
let hawkersCache: GeoJSON.FeatureCollection | null = null;
let uraCache: GeoJSON.FeatureCollection | null = null;

function loadJSON(filename: string): GeoJSON.FeatureCollection | null {
  try {
    const filePath = path.join(
      process.cwd(),
      "src/lib/locationIntel/datasets",
      filename
    );
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function getSchoolsDataset(): GeoJSON.FeatureCollection | null {
  if (!schoolsCache) schoolsCache = loadJSON("schools.json");
  return schoolsCache;
}

export function getHawkersDataset(): GeoJSON.FeatureCollection | null {
  if (!hawkersCache) hawkersCache = loadJSON("hawkers.json");
  return hawkersCache;
}

export function getURADataset(): GeoJSON.FeatureCollection | null {
  if (!uraCache) uraCache = loadJSON("ura-master-plan.json");
  return uraCache;
}
```

Run `npm run type-check`. Confirm PASSED before Phase D.

---

### Phase D — URA Landed Zoning Service

**Create `src/lib/locationIntel/zoningLookup.ts`:**

```typescript
import * as turf from "@turf/turf";
import { getURADataset } from "./loadDataset";

export interface ZoningResult {
  type: string | null;
  planningArea: string | null;
  source: string;
}

export function lookupLandedZoning(
  lat: number,
  lng: number
): ZoningResult {
  const dataset = getURADataset();

  if (!dataset) {
    return { type: null, planningArea: null, source: "dataset_missing" };
  }

  const point = turf.point([lng, lat]); // GeoJSON is [lng, lat]

  for (const feature of dataset.features) {
    if (!feature.geometry) continue;
    try {
      if (turf.booleanPointInPolygon(point, feature as turf.Feature)) {
        const props = feature.properties ?? {};
        return {
          type: props.LU_DESC ?? props.lu_desc ?? null,
          planningArea: props.PLN_AREA_N ?? props.pln_area_n ?? null,
          source: "ura_master_plan_2019",
        };
      }
    } catch {
      continue;
    }
  }

  return { type: null, planningArea: null, source: "no_match" };
}
```

Run `npm run type-check`. Confirm PASSED before Phase E.

---

### Phase E — Schools Service

**Create `src/lib/locationIntel/schoolsLookup.ts`:**

```typescript
import { haversineDistanceM } from "../services/onemap";
import { getSchoolsDataset } from "./loadDataset";
import { ISchoolPOI } from "../models/Property";

export interface SchoolsResult {
  within1km: ISchoolPOI[];
  within2km: ISchoolPOI[];
}

export function findNearbySchools(
  lat: number,
  lng: number
): SchoolsResult {
  const dataset = getSchoolsDataset();

  if (!dataset) {
    return { within1km: [], within2km: [] };
  }

  const within2km: ISchoolPOI[] = [];

  for (const feature of dataset.features) {
    const props = feature.properties ?? {};
    // Try multiple coordinate field names from data.gov.sg schema
    const schoolLat = props.latitude ?? props.lat ?? props.LATITUDE;
    const schoolLng = props.longitude ?? props.lng ?? props.LONGITUDE;
    const name = props.school_name ?? props.name ?? props.NAME ?? "Unknown School";

    if (!schoolLat || !schoolLng) continue;

    const distM = haversineDistanceM(lat, lng, Number(schoolLat), Number(schoolLng));

    if (distM <= 2000) {
      within2km.push({
        name: String(name),
        distanceM: Math.round(distM),
        type: props.nature_code ?? props.school_type ?? undefined,
      });
    }
  }

  // Sort by distance
  within2km.sort((a, b) => a.distanceM - b.distanceM);

  // Cap lists
  const within1km = within2km
    .filter(s => s.distanceM <= 1000)
    .slice(0, 10);
  const within2kmCapped = within2km.slice(0, 20);

  return { within1km, within2km: within2kmCapped };
}
```

Run `npm run type-check`. Confirm PASSED before Phase F.

---

### Phase F — Malls Service (OneMap Themes API)

**Create `src/lib/locationIntel/mallsLookup.ts`:**

```typescript
import { IMallPOI } from "../models/Property";
import { haversineDistanceM } from "../services/onemap";

const ONEMAP_THEMES_URL = "https://www.onemap.gov.sg/api/public/themesvc/retrieveTheme";

export interface MallsResult {
  malls: IMallPOI[];
}

export async function findNearbyMalls(
  token: string,
  lat: number,
  lng: number,
  radiusM: number = 2000
): Promise<MallsResult> {
  try {
    const url = new URL(ONEMAP_THEMES_URL);
    url.searchParams.set("queryName", "SHOPPING_MALL");
    url.searchParams.set("token", token);

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) return { malls: [] };
    const data = await res.json();

    const results: IMallPOI[] = [];

    for (const item of data?.SrchResults ?? []) {
      const itemLat = parseFloat(item.LATITUDE ?? item.latitude ?? "");
      const itemLng = parseFloat(item.LONGITUDE ?? item.longitude ?? "");
      const name = item.NAME ?? item.name ?? "Unknown Mall";

      if (isNaN(itemLat) || isNaN(itemLng)) continue;

      const distM = haversineDistanceM(lat, lng, itemLat, itemLng);
      if (distM <= radiusM) {
        results.push({ name: String(name), distanceM: Math.round(distM) });
      }
    }

    results.sort((a, b) => a.distanceM - b.distanceM);
    return { malls: results.slice(0, 10) };
  } catch {
    return { malls: [] };
  }
}
```

Run `npm run type-check`. Confirm PASSED before Phase G.

---

### Phase G — Hawker Centres Service

**Create `src/lib/locationIntel/hawkersLookup.ts`:**

```typescript
import { IHawkerPOI } from "../models/Property";
import { haversineDistanceM } from "../services/onemap";
import { getHawkersDataset } from "./loadDataset";

export interface HawkersResult {
  hawkerCentres: IHawkerPOI[];
}

export function findNearbyHawkerCentres(
  lat: number,
  lng: number,
  radiusM: number = 1500
): HawkersResult {
  const dataset = getHawkersDataset();

  if (!dataset) return { hawkerCentres: [] };

  const results: IHawkerPOI[] = [];

  for (const feature of dataset.features) {
    const props = feature.properties ?? {};
    // Try coordinate fields from data.gov.sg hawker centres schema
    const hLat = props.latitude_hc ?? props.lat ?? props.LATITUDE;
    const hLng = props.longitude_hc ?? props.lng ?? props.LONGITUDE;
    const name = props.name ?? props.NAME ?? props.description_myenv ?? "Hawker Centre";

    if (!hLat || !hLng) continue;

    const distM = haversineDistanceM(lat, lng, Number(hLat), Number(hLng));
    if (distM <= radiusM) {
      results.push({ name: String(name), distanceM: Math.round(distM) });
    }
  }

  results.sort((a, b) => a.distanceM - b.distanceM);
  return { hawkerCentres: results.slice(0, 10) };
}
```

Run `npm run type-check`. Confirm PASSED before Phase H.

---

### Phase H — Integrate All into enrichPropertyLocationIntel

**File: `src/lib/locationIntel/enrichPropertyLocationIntel.ts`**

**1. Read the file in full first**

**2. After the existing MRT enrichment block succeeds (status "ok"), add:**

```typescript
// Step 3: URA Landed Zoning (sync, no API call)
const zoning = lookupLandedZoning(geo.lat, geo.lng);
intelUpdate.landedZoningType = zoning.type ?? undefined;
intelUpdate.landedZoningPlanningArea = zoning.planningArea ?? undefined;
intelUpdate.landedZoningSource = zoning.source;
intelUpdate.landedZoningComputedAt = now;

// Step 4: Schools (sync, dataset-based)
const { within1km, within2km } = findNearbySchools(geo.lat, geo.lng);
intelUpdate.schoolsWithin1km = within1km;
intelUpdate.schoolsWithin2km = within2km;
intelUpdate.schoolsComputedAt = now;

// Step 5: Malls (async, OneMap Themes API)
const { malls } = await findNearbyMalls(token, geo.lat, geo.lng);
intelUpdate.nearbyMalls = malls;
intelUpdate.mallsComputedAt = now;

// Step 6: Hawker Centres (sync, dataset-based)
const { hawkerCentres } = findNearbyHawkerCentres(geo.lat, geo.lng);
intelUpdate.nearbyHawkerCentres = hawkerCentres;
intelUpdate.hawkerCentresComputedAt = now;
```

Add the necessary imports at the top of the file:
```typescript
import { lookupLandedZoning } from "./zoningLookup";
import { findNearbySchools } from "./schoolsLookup";
import { findNearbyMalls } from "./mallsLookup";
import { findNearbyHawkerCentres } from "./hawkersLookup";
```

**Important:** Wrap Steps 3–6 in individual try/catch blocks so a failure in one does not stop the others. Each step failing should just leave that field undefined — not fail the whole enrichment.

Run `npm run type-check`. Confirm PASSED before Phase I.

---

### Phase I — Property Detail Page Display

**File: `src/app/(public)/properties/[id]/page.tsx`**

> **Note:** The JSX blocks below are directional scaffolds only.
> Read the actual file first and match the existing wrapper elements,
> className patterns, and component structure. Do not copy-paste
> these blocks literally without adapting to the existing page layout.

**1. Read the file in full**

**2. Add location intel section below the existing MRT info:**

```tsx
{/* Landed Zoning */}
{property.landedZoningType && (
  
    Zoning
    {property.landedZoningType}
    {property.landedZoningPlanningArea && (
      {property.landedZoningPlanningArea}
    )}
  
)}

{/* Schools */}
{(property.schoolsWithin1km?.length > 0 || property.schoolsWithin2km?.length > 0) && (
  
    Nearby Schools
    {property.schoolsWithin1km?.length > 0 && (
      
        Within 1km:
        
          {property.schoolsWithin1km.map((s, i) => (
            {s.name} — {Math.round(s.distanceM)}m
          ))}
        
      
    )}
    {property.schoolsWithin2km?.length > 0 && (
      
        Within 2km:
        
          {property.schoolsWithin2km
            .filter(s => s.distanceM > 1000)
            .map((s, i) => (
              {s.name} — {Math.round(s.distanceM)}m
            ))}
        
      
    )}
  
)}

{/* Malls */}
{property.nearbyMalls?.length > 0 && (
  
    Nearby Malls
    
      {property.nearbyMalls.map((m, i) => (
        {m.name} — {Math.round(m.distanceM)}m
      ))}
    
  
)}

{/* Hawker Centres */}
{property.nearbyHawkerCentres?.length > 0 && (
  
    Nearby Food Centres
    
      {property.nearbyHawkerCentres.map((h, i) => (
        {h.name} — {Math.round(h.distanceM)}m
      ))}
    
  
)}
```

Match existing style of the MRT info section already in the file. Use the same className patterns.

---

### Phase J — Admin: Show locationIntelStatus + Retry Button

**File: `src/app/(admin)/admin/verifyProperties/page.tsx`**

**1. Read the file in full**

**2. In the property detail view, add a location intel status badge:**

```tsx
{property.locationIntelStatus && (
  <span className={`text-xs px-2 py-1 rounded-full ${
    property.locationIntelStatus === "ok"
      ? "bg-green-100 text-green-700"
      : property.locationIntelStatus === "failed"
      ? "bg-red-100 text-red-700"
      : "bg-gray-100 text-gray-500"
  }`}>
    Location Intel: {property.locationIntelStatus}
  
)}
```

**3. Add a "Retry Intel" button next to the status badge:**

```tsx
{(property.locationIntelStatus === "failed" ||
  property.locationIntelStatus === "skipped") && (
  <button
    onClick={async () => {
      await fetch(`/api/admin/properties/${property._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "retry-intel" }),
        credentials: "include",
      });
      // Refresh the property data
      window.location.reload();
    }}
    className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
  >
    Retry Intel
  
)}
```

Run `npm run type-check` then `npm run build`.

---

## Files to Create (new)

```
src/lib/locationIntel/datasets/README.md
src/lib/locationIntel/loadDataset.ts
src/lib/locationIntel/zoningLookup.ts
src/lib/locationIntel/schoolsLookup.ts
src/lib/locationIntel/mallsLookup.ts
src/lib/locationIntel/hawkersLookup.ts
```

## Files to Modify

```
src/lib/services/onemap.ts                              — async token + auto-refresh
src/lib/locationIntel/enrichPropertyLocationIntel.ts    — integrate all 4 new steps
src/lib/models/Property.ts                              — new location intel fields
src/app/api/admin/properties/[id]/route.ts              — retry-intel action
src/app/(public)/properties/[id]/page.tsx               — display new fields
src/app/(admin)/admin/verifyProperties/page.tsx         — status badge + retry button
```

---

## Dataset Download Checklist (do before testing)

- [ ] Go to https://data.gov.sg/dataset/school-directory-and-information
  - Download as GeoJSON → save as `src/lib/locationIntel/datasets/schools.json`
- [ ] Go to https://data.gov.sg/dataset/hawker-centres
  - Download as GeoJSON → save as `src/lib/locationIntel/datasets/hawkers.json`
- [ ] Go to https://data.gov.sg/dataset/master-plan-2019-land-use-layer
  - Download as GeoJSON → save as `src/lib/locationIntel/datasets/ura-master-plan.json`
  - Note: This file is large (~50MB). Point-in-polygon queries will be slow without spatial indexing. Start with this approach — optimize with R-tree index if needed.
- [ ] Add `ONEMAP_API_EMAIL` and `ONEMAP_API_PASSWORD` to `.env.local`

---

## Manual Tests After Implementation

```
1. Create a new property with a Singapore address
   → Check MongoDB: locationIntelStatus === "ok"
   → walkingMinutesToNearestMrt populated
   → schoolsWithin1km and schoolsWithin2km populated (if datasets loaded)
   → nearbyMalls populated
   → nearbyHawkerCentres populated
   → landedZoningType populated (if URA dataset loaded)

2. Property detail page (/properties/[id]):
   → MRT walking info shown (already working)
   → Schools section visible with names and distances
   → Malls section visible
   → Hawker centres section visible
   → Zoning section visible (for landed properties)

3. Admin verifyProperties page:
   → Each property shows location intel status badge (ok/failed/skipped)
   → Failed/skipped properties show "Retry Intel" button
   → Clicking retry re-runs enrichment and refreshes

4. OneMap token auto-refresh:
   → Remove ONEMAP_ACCESS_TOKEN from .env.local
   → Add ONEMAP_API_EMAIL and ONEMAP_API_PASSWORD
   → Create a property → enrichment still succeeds (token fetched automatically)

5. Dataset missing graceful degradation:
   → Delete schools.json temporarily
   → Create a property → locationIntelStatus still "ok"
   → schoolsWithin1km is empty array (not an error)
```

---

## Important Notes

1. **Dataset file sizes:** URA master plan GeoJSON can be 50–100MB. This is fine for server-side use but means cold starts on serverless may be slow. If performance is an issue, switch to a MongoDB-stored spatial collection with `2dsphere` index in a future optimization.

2. **Malls API:** OneMap Themes API returns all malls in Singapore per call — filter by radius client-side (haversine). Cache the response for 24 hours to avoid repeated large API calls.

3. **Schools policy note:** "Within 1km" has a specific legal meaning in Singapore for Primary 1 school registration (MOE balloting). Add a disclaimer on the UI: *"Distance is approximate and for reference only. Please verify with MOE for official school registration eligibility."*

4. **Existing properties:** All current properties in the database have no school/mall/hawker data. Consider creating a backfill script (`scripts/backfill-location-intel.ts`) after this is deployed to re-enrich existing listings.

---

## Definition of Done

- [ ] OneMap token auto-refreshes without manual rotation
- [ ] Schools within 1km and 2km stored and displayed on property detail
- [ ] Nearby malls stored and displayed
- [ ] Nearby hawker/food centres stored and displayed
- [ ] URA landed zoning stored and displayed (when dataset loaded)
- [ ] Admin can see location intel status per property
- [ ] Admin can trigger manual retry for failed enrichments
- [ ] All new steps are individually fault-tolerant (one failure does not affect others)
- [ ] `npm run type-check` passes
- [ ] `npm run build` passes
