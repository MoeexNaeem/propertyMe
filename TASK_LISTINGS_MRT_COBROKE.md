# Task — Listings Page: MRT Walk Time + Cobroke Display
*Branch: `develop` | Date: May 4, 2026*

> Read this file fully before touching any code.
> Run `npm run type-check` after every phase. Stop on any failure.

---

## What the client wants

1. On every property card on the listings page (`/listings`):
   - Under the property title, above the district line
   - Show: `[X] mins walk to [Station Name] MRT`
   - Example: `7 mins walk to Kovan MRT`

2. Cobroke info on the card:
   - Already partially done — a "Co-broke" pill shows for non-buyers
   - Needs to be strictly agent-only (not just non-buyer)
   - Already enforced server-side from Task 5 (API strips fields for non-agents)

---

## Current state (verified by code read — do not re-verify)

| Item | Status |
|---|---|
| `walkingMinutesToNearestMrt` on Property schema | ✅ EXISTS — `Number, min: 0` |
| `nearMrt` on Property schema | ✅ EXISTS — `String, enum MRT_AND_LRT_STATIONS` |
| Both fields returned by `GET /api/agent/properties` | ✅ YES — only `-description` is excluded |
| `PropertyCard` cobroke pill | ✅ EXISTS — shows when `!isBuyer && openToCobroke` |
| `isAgent` passed to `PropertyCard` | ❌ NO — card uses `useAuth()` internally |
| API strips cobroke for non-agents | ✅ YES — Task 5 already done |
| `walkingMinutesToNearestMrt` in `IProperty` on card | ❌ NOT in local interface |
| `nearMrt` in `IProperty` on card | ❌ NOT in local interface |
| MRT displayed anywhere on card | ❌ NO |

---

## What needs to change

### File 1 — `src/components/PropertyCard.tsx`

**Change 1 — Extend local `IProperty` interface:**
Add these two fields:
```typescript
nearMrt?: string;
walkingMinutesToNearestMrt?: number;
```

**Change 2 — Add MRT walk time display:**

Position: between `propertyTitle` and the `district` line.

Logic:
```tsx
{walkingMinutesToNearestMrt && nearMrt && (
  
    {walkingMinutesToNearestMrt} mins walk to {nearMrt}
  
)}
```

Only show if BOTH fields have values. If either is missing, show nothing.

**Change 3 — Fix cobroke pill to agent-only:**

Current condition: `user && !isBuyer && property.openToCobroke`
New condition: `user && user.role === "agent" && property.openToCobroke`

Note: The API already strips `openToCobroke` for non-agents (Task 5), so this is a UI-level safeguard only. Both layers now protect it.

---

### File 2 — `src/components/ListingsClient.tsx`

**Change 1 — Extend local `IProperty` interface:**
Add to the existing interface in this file:
```typescript
nearMrt?: string;
walkingMinutesToNearestMrt?: number;
```

No other changes needed — the full property object is already passed to `PropertyCard` via `property={p}`.

---

### File 3 — `src/app/api/agent/properties/route.ts`

**Verify only — no change expected:**
Confirm that `walkingMinutesToNearestMrt` and `nearMrt` are NOT in a `.select()` exclusion list.
Current `.select("-description")` already passes both fields through.
If confirmed — no change needed. If for any reason they are excluded, remove the exclusion.

---

## Display format

The MRT line should render as:
```
7 mins walk to Kovan MRT
```

- Use the exact value from `walkingMinutesToNearestMrt` (integer)
- Use the exact string from `nearMrt` for the station name
- The word "MRT" is appended as a suffix — do not rely on `nearMrt` containing it

Check if `nearMrt` enum values already include "MRT" in the string (e.g. "Kovan MRT" vs "Kovan"). If they include it — do not append "MRT". If they do not — append it. Read the `MRT_AND_LRT_STATIONS` constant in `Property.ts` to confirm.

---

## Phase plan

### Phase A — Read and confirm before any code
1. Read `MRT_AND_LRT_STATIONS` in `src/lib/models/Property.ts`
   - Do the station name strings include "MRT" / "LRT" already? YES or NO
   - This determines the display format
2. Confirm `walkingMinutesToNearestMrt` is not excluded in the GET route

Report findings. Then proceed to Phase B.

---

### Phase B — Implement

1. Update `IProperty` interface in `PropertyCard.tsx`
2. Add MRT walk time display between title and district
3. Fix cobroke condition to `user.role === "agent"`
4. Update `IProperty` interface in `ListingsClient.tsx`

Run `npm run type-check` — confirm PASSED.

---

### Phase C — Verify and build

Run:
```bash
npm run type-check
npm run build
```

Both must pass before reporting done.

---

## Manual tests after implementation

1. **MRT data exists on a property:**
   - Open `/listings`
   - Find a property that has both `nearMrt` and `walkingMinutesToNearestMrt` set
   - Card should show: `[X] mins walk to [Station] MRT` between title and district

2. **MRT data missing:**
   - Find a property with no MRT data
   - Card shows nothing between title and district — no empty line, no "0 mins"

3. **Cobroke pill — as agent:**
   - Log in as agent
   - Open `/listings`
   - A cobroke-enabled property shows the "Co-broke" pill

4. **Cobroke pill — as buyer:**
   - Log in as buyer
   - Open `/listings`
   - No cobroke pill visible on any card

5. **Cobroke pill — not logged in:**
   - Open `/listings` without logging in
   - No cobroke pill visible

6. **No MRT data in codebase yet:**
   - `walkingMinutesToNearestMrt` is likely `0` or `null` on all existing properties
   - The card should gracefully show nothing (condition guards against falsy values)

---

## Important notes

- Do NOT create any new API routes for this task
- Do NOT modify the Property schema
- Do NOT modify any admin pages
- Do NOT modify the property detail page (`/properties/[id]`)
- Scope is strictly `PropertyCard.tsx` and `ListingsClient.tsx` only (plus Phase A read-only check of the GET route)
- `walkingMinutesToNearestMrt` data will be populated in a future task (Task 4 — Location Intelligence). For now the display logic must exist but will show nothing on properties with no data.

---

## Definition of done

- [ ] MRT walk time displays on cards that have both fields populated
- [ ] Cards with no MRT data show nothing (no empty line)
- [ ] Cobroke pill shows only for logged-in agents
- [ ] `npm run type-check` passes
- [ ] `npm run build` passes
