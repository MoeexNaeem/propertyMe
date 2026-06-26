# Buyer Questionnaire + Smart Search + Alerts
*Branch: develop | Date: May 4, 2026*

---

## Current state (verified — do not re-verify)

| Item | Status |
|---|---|
| buyerProfile on User | ✅ EXISTS (interests, min/maxBudget, preferredDistricts, preferredPropertyTypes) |
| Questionnaire page | ❌ NONE |
| SavedSearch model | ❌ NONE |
| Saved searches API | ❌ NONE |
| Buyer profile API (update) | ❌ NONE |
| Alert email | ❌ NONE (only reset-password email exists) |
| Match-and-alert logic | ❌ NONE |
| Buyer dashboard pages | ❌ Only favorites/page.tsx |

---

## Architecture

- **Questionnaire** = expanded `buyerProfile` on the User model, editable via `/api/buyer/profile`
- **Saved Search** = separate `SavedSearch` collection (filters snapshot + alertEnabled flag)
- **Alert trigger** = when admin approves a property, `matchAndAlert()` fires: finds all enabled saved searches whose criteria match the property, sends one alert email per matching buyer
- **Email** = nodemailer via existing `transporter` (Gmail), new template `sendPropertyAlertEmail.ts`
- **No cron needed** — event-driven on approval

---

## Phase Plan

### Phase A — SavedSearch model
**Create `src/lib/models/SavedSearch.ts`**

Fields:
- `buyerId` — ObjectId ref User
- `name` — string (buyer-given label, e.g. "4-bed Freehold near Orchard")
- `filters` — subdocument:
  - `propertyTypes[]` string
  - `districts[]` string
  - `priceMin` number
  - `priceMax` number
  - `minBedrooms` number
  - `maxBedrooms` number
  - `tenure[]` string
  - `facing[]` string
  - `mrt[]` string
  - `condition[]` string
  - `landSizeMin` number
  - `landSizeMax` number
  - `amenities[]` string
- `alertEnabled` — boolean, default true
- `lastAlertedAt` — Date
- `createdAt` / `updatedAt` — timestamps

Indexes: `{ buyerId: 1 }`, `{ alertEnabled: 1 }`

---

### Phase B — Extend User buyerProfile
**Modify `src/lib/models/User.ts`**

Add to `BuyerProfile` interface and `buyerProfile` schema:
- `phone` — string (buyer contact)
- `minBedrooms` — number
- `maxBedrooms` — number
- `preferredMrt` — string[]
- `preferredTenure` — string[]
- `preferredCondition` — string[]

---

### Phase C — Buyer API routes

**1. `src/app/api/buyer/profile/route.ts`**
- `GET` — return current buyer's buyerProfile fields
- `PUT` — update buyerProfile fields (whitelist only; no role/password changes)

**2. `src/app/api/buyer/saved-searches/route.ts`**
- `GET` — list buyer's saved searches
- `POST` — create new saved search (max 10 per buyer enforced server-side)

**3. `src/app/api/buyer/saved-searches/[id]/route.ts`**
- `DELETE` — remove a saved search
- `PATCH` — toggle `alertEnabled` or rename

---

### Phase D — Alert email + matchAndAlert utility

**`src/lib/email/sendPropertyAlertEmail.ts`**
HTML email template showing:
- Property title, price, district, bedrooms, MRT
- "View Property" button linking to `/properties/[id]`
- "Manage Alerts" link to `/buyer/saved-searches`

**`src/lib/matchAndAlert.ts`**
- Input: newly approved property
- Loads all `SavedSearch` where `alertEnabled: true`
- For each, checks if property matches all non-empty filter criteria
- Fetches buyer email from User
- Sends `sendPropertyAlertEmail` (fire-and-forget; errors logged, never throw)
- Updates `lastAlertedAt` on matched search

Matching logic (all criteria are AND; empty/absent = wildcard):
- `propertyTypes` → `property.propertyType` in list
- `districts` → `property.district` in list
- `priceMin/Max` → price within range
- `minBedrooms` → `property.bedrooms >= minBedrooms`
- `maxBedrooms` → `property.bedrooms <= maxBedrooms`
- `tenure` → `property.tenure` in list
- `condition` → `property.condition` in list
- `mrt` → `property.nearMrt` in list
- `landSizeMin/Max` → landSize within range
- `amenities` → all required amenities present in property

---

### Phase E — Hook into admin property approval
**Modify `src/app/api/admin/properties/[id]/route.ts`**

In the `PATCH` handler, after `property.save()`, when `action === "approve"`:
```typescript
// Fire-and-forget — never block admin response
matchAndAlert(property).catch((err) =>
  console.error("matchAndAlert error:", err)
);
```

---

### Phase F — Buyer pages

**`src/app/(buyer)/buyer/profile/page.tsx`** — Questionnaire
- Fetch current profile via `GET /api/buyer/profile`
- Form fields: name, phone, budget min/max, preferred districts (multi-select), preferred property types (multi-select), preferred MRT (searchable multi-select), min/max bedrooms, tenure (multi-select), condition (multi-select)
- Save via `PUT /api/buyer/profile`
- Match the visual style of agent profile page (red accent, white card)

**`src/app/(buyer)/buyer/saved-searches/page.tsx`** — Saved Searches
- List all saved searches via `GET /api/buyer/saved-searches`
- Each card: name, filter summary, alert toggle, delete button
- "+ Save Current Search" button (reads URL search params from `/listings` page if present)
- "Create New Search" form: name + filter picker reusing ListingFilters values

---

## Files to create

```
src/lib/models/SavedSearch.ts
src/lib/email/sendPropertyAlertEmail.ts
src/lib/matchAndAlert.ts
src/app/api/buyer/profile/route.ts
src/app/api/buyer/saved-searches/route.ts
src/app/api/buyer/saved-searches/[id]/route.ts
src/app/(buyer)/buyer/profile/page.tsx
src/app/(buyer)/buyer/saved-searches/page.tsx
```

## Files to modify

```
src/lib/models/User.ts                          — expand buyerProfile
src/app/api/admin/properties/[id]/route.ts      — hook matchAndAlert
```

---

## Definition of Done

- [ ] Buyer can fill in questionnaire at `/buyer/profile` and save it
- [ ] Buyer can create/delete saved searches at `/buyer/saved-searches`
- [ ] Buyer can toggle alerts on/off per saved search
- [ ] When admin approves a property, matching buyers receive an alert email
- [ ] `npm run type-check` passes
- [ ] `npm run build` passes
