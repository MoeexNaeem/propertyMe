# SGLanded — Security & Quality Audit
*Completed: April 25, 2026 | Full read coverage: all 41 API routes, all lib files, all admin UI pages, key components*

> **Purpose:** This file is the authoritative reference for the fix implementation phase.
> Do NOT delete or edit findings without re-reading the source file first.
> Every finding below was verified by reading the actual file — no inferences from filenames.

---

## Quick Reference — Severity Index

| # | Severity | Finding | File(s) |
|---|----------|---------|---------|
| 1 | CRITICAL | Next.js middleware is dead code | `src/lib/middleware.ts` |
| 2 | CRITICAL | Unauthenticated file upload to Cloudinary | `api/upload/route.ts` |
| 3 | CRITICAL | Super admin password compared in plaintext | `api/admin/login/route.ts` |
| 4 | CRITICAL | Admin password change mutates `process.env` — does not persist | `api/admin/change-password/route.ts` |
| 5 | CRITICAL | Property verification broken at schema AND API level | `models/Property.ts`, `api/admin/properties/[id]/route.ts` |
| 6 | CRITICAL | Public debug endpoint exposes DB status | `api/test-db/route.ts` |
| 7 | HIGH | Contact form has no rate limiting | `api/contact-submissions/route.ts` |
| 8 | HIGH | Forgot-password has no rate limiting | `api/agent/forgot-password/route.ts` |
| 9 | HIGH | Agent PUT spreads raw body — ownership transfer risk | `api/agent/properties/[id]/route.ts` |
| 10 | HIGH | Password reset token stored in plaintext in DB | `api/agent/forgot-password/route.ts` |
| 11 | HIGH | Agent signup skips password strength validation | `api/agent/signup/route.ts` |
| 12 | HIGH | Password reset skips password strength validation | `api/agent/reset-password/route.ts` |
| 13 | HIGH | N+1 query in agents export | `api/admin/agents/export/route.ts` |
| 14 | HIGH | N+1 favorite check — one API call per property card on mount | `components/PropertyCard.tsx` |
| 15 | HIGH | Subadmin password minimum weaker than buyer minimum | `api/admin/subadmins/route.ts` |
| 16 | MEDIUM | `bcrypt` and `bcryptjs` both in production dependencies | `package.json` |
| 17 | MEDIUM | Three logout routes with inconsistent cookie/sameSite behavior | `api/auth/logout`, `api/agent/logout` |
| 18 | MEDIUM | AuthContext hits the DB on every client-side route change | `contexts/AuthContext.tsx` |
| 19 | MEDIUM | Listings page — no server-side filtering or pagination | `components/ListingsClient.tsx` |
| 20 | MEDIUM | Two different email validation regexes in production | `lib/validation.ts`, `api/contact-submissions/route.ts` |
| 21 | MEDIUM | `details: err.message` leaks internal errors to clients in admin routes | `api/admin/trash/*`, bulk-delete routes |
| 22 | LOW | Dead `checkAuth` function inside dashboard `useEffect` | `admin/dashboard/page.js` |
| 23 | LOW | Favorite `mainImage` field never populated on creation | `api/buyer/favorites/route.ts`, `models/Favorite.ts` |
| 24 | LOW | Unused production packages | `package.json` |
| 25 | LOW | All admin UI pages are plain JavaScript | `src/app/(admin)/admin/**/*.js` |
| 26 | LOW | CSP headers configured in dead middleware only | `src/lib/middleware.ts`, `next.config.mjs` |
| 27 | LOW | `next: { revalidate: 60 }` set on a client-component fetch — has no effect | `components/ListingsClient.tsx` |

---

## CRITICAL Findings

---

### FINDING 1 — Next.js Middleware is Dead Code

**Severity:** Critical
**Files read:** `src/lib/middleware.ts` (full), glob search for `src/middleware.ts` (0 results), glob search for `middleware.ts` at root (0 results)

**What was confirmed by reading the file:**
The file exports a `middleware` function and a `config` object — the correct structure for Next.js middleware. However, Next.js only loads this module when it is located at `src/middleware.ts` or `middleware.ts` (project root). The file is at `src/lib/middleware.ts`. Next.js never loads it. Everything in it is dead code.

**What is dead because of this:**
- Edge-level route protection for `/agent/*`, `/admin/*`, `/buyer/*`, `/dashboard/*`
- Content Security Policy headers (defined only in this file, not in `next.config.mjs`)
- All `X-Forwarded-*` token validation at the edge

**What still works (not dead):**
- Per-route API auth checks via `getAuthUser()` and `isAnyAdmin()` — these run inside route handlers and are unaffected
- Security headers from `next.config.mjs` (`X-Content-Type-Options`, `X-Frame-Options`, etc.) — those apply correctly
- Admin UI pages do client-side auth checks via `useEffect → fetch /api/auth/me` — these still fire, but only after the page renders

**Net impact:** A user who navigates directly to `/admin/dashboard` with no token will see a brief flash of the authenticated UI before being redirected. More importantly, server-rendered content at those routes is briefly accessible. API routes are still protected individually.

**What the dead middleware contains (for reference during fix):**

```typescript
// src/lib/middleware.ts — currently dead, never executed

const PUBLIC_ROUTES = ["/login", "/signup", "/forgot-password", "/reset-password",
  "/", "/listings", "/districts", "/properties", "/contact", "/agents"];

const CSP_PUBLIC = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; ...";
const CSP_PROTECTED = "default-src 'self'; script-src 'self' 'unsafe-inline'; ...";

// Role enforcement: /agent → role must be "agent", /buyer → "buyer", /admin → "admin"
// Uses jwt.verify() with issuer: "sglanded", audience: "sglanded-users"

export const config = {
  matcher: ["/agent/:path*", "/admin/:path*", "/buyer/:path*", "/dashboard/:path*", "/login", "/signup"],
};
```

**Fix:** Create `src/middleware.ts` and move or re-export the logic from `src/lib/middleware.ts`. The middleware file content is correct — only the location is wrong.

---

### FINDING 2 — Unauthenticated File Upload to Cloudinary

**Severity:** Critical
**File read:** `src/app/api/upload/route.ts` (full, 49 lines)

**Exact code (lines 8–11):**
```typescript
export async function POST(req: Request): Promise<Response> {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    // ← No auth check. Processing begins immediately.
```

**What the route does:**
- Accepts any `multipart/form-data` POST
- Checks only `instanceof File` — no MIME type validation, no extension check, no size limit
- Uploads directly to Cloudinary folder `sglanded/properties`
- Returns `secure_url` and `public_id` to the caller

**Why it matters:**
- Anyone can upload any file (including large binary files) to the Cloudinary account
- Cloudinary costs are usage-based — storage abuse directly affects billing
- The returned `public_id` and `secure_url` can then be submitted to any property or profile endpoint, associating arbitrary content with real listings

**What is NOT a risk here:** Cloudinary itself does not execute uploaded files, so remote code execution through this vector is not a concern. The risk is cost/storage abuse and content abuse.

**Fix:** Add `getAuthUser()` at the top of the handler. Only agents and admins should be able to upload. Alternatively, restrict further: only verified agents.

---

### FINDING 3 — Super Admin Password Compared in Plaintext

**Severity:** Critical
**File read:** `src/app/api/admin/login/route.ts` (full, 135 lines)

**Exact code (lines 41–44):**
```typescript
if (
  cleanEmail === process.env.ADMIN_EMAIL &&
  password === process.env.ADMIN_PASSWORD  // Direct string comparison — not bcrypt
) {
```

**What this means:**
- The highest-privilege account in the system authenticates with `===` equality
- Every other user's password (buyers, agents, subadmins) goes through `bcrypt.compare()` with 10 salt rounds
- `process.env.ADMIN_PASSWORD` is a plaintext string in the deployment environment config
- Timing attacks are trivially possible on this comparison vs. bcrypt which is constant-time by design
- If environment variables are ever logged, this credential is exposed

**Contrast with subadmin login (same file, lines 96–97):**
```typescript
const passwordMatch = await bcrypt.compare(password, subadmin.password);
```

**Fix:** On server startup, hash a known reference value and compare with `bcrypt.compare()`. Long-term: migrate super admin to a DB-stored bcrypt hash (same as Finding 4).

---

### FINDING 4 — Admin Password Change Does Not Persist

**Severity:** Critical
**File read:** `src/app/api/admin/change-password/route.ts` (full, 64 lines)

**Exact code (lines 43–52):**
```typescript
// Verify current password with hardcoded admin credentials
if (currentPassword !== process.env.ADMIN_PASSWORD) {
  return Response.json({ error: "Current password is incorrect" }, { status: 401 });
}

// Update environment password (in production, use a secure method)
process.env.ADMIN_PASSWORD = newPassword;  // ← Mutates in-memory env only
```

**Three separate problems in this one file:**

1. **The change does not persist.** `process.env` in Node.js is a runtime in-memory object. Assigning to it modifies the value for the current process only. On server restart, redeploy, or on any other serverless instance that has not handled this request, `ADMIN_PASSWORD` reverts to the original env value.

2. **The new password is stored in plaintext.** Even within the running process, the changed password is a plaintext string, not a bcrypt hash. The comment in the file says `// In production, use a secure method` — the developer knew this was a placeholder.

3. **`bcryptjs` is imported but never used:**
   ```typescript
   import bcrypt from "bcryptjs";  // Imported but not called anywhere in the file
   ```
   This is also why `bcryptjs` exists in `package.json` — it was intended for this route but never actually wired up.

**Fix:** Store the super admin credential in MongoDB as a hashed password (same model as subadmins). Remove the env-var comparison pattern entirely. Remove the `bcryptjs` dependency.

---

### FINDING 5 — Property Verification Broken at Schema AND API Level

**Severity:** Critical
**Files read:** `src/lib/models/Property.ts` (full), `src/app/api/admin/properties/[id]/route.ts` (full), `src/app/(admin)/admin/verifyProperties/page.js` (full)

**Failure 1 — Schema has no pending state:**

```typescript
// src/lib/models/Property.ts
export enum PropertyStatus {
  APPROVED = "approved",
  // ← No PENDING, no REJECTED
}

// Schema default:
status: {
  type: String,
  enum: Object.values(PropertyStatus),
  default: PropertyStatus.APPROVED,  // ← All new properties are immediately live
},
```

Every property created by an agent is immediately published with `status: "approved"`. There is no pending state in the schema. When the agent POSTs to `/api/agent/properties`, the created property's status is `"approved"` before any admin sees it.

**Failure 2 — API route has no PATCH handler:**

```typescript
// src/app/api/admin/properties/[id]/route.ts — full file contents:
export async function DELETE(...) { ... }  // Only this exists
// No GET, no PATCH, no PUT
```

The `verifyProperties/page.js` calls:
```javascript
await apiRequest(`/api/admin/properties/${propertyId}`, "PATCH", { action });
// → Returns 405 Method Not Allowed from Next.js
```

The approve/reject buttons in the property verification UI have never functioned. This is not a regression — the feature was never completed.

**Fix:**
- Add `PENDING = "pending"` to `PropertyStatus` enum
- Change schema default to `PropertyStatus.PENDING`
- Add `PATCH` handler to `/api/admin/properties/[id]/route.ts` that accepts `{ action: "approve" | "reject" }` and updates `status` field with admin auth check

---

### FINDING 6 — Public Debug Endpoint Exposes DB Connectivity

**Severity:** Critical
**File read:** `src/app/api/test-db/route.ts` (full, 7 lines)

```typescript
export async function GET(): Promise<Response> {
  await connectDB();
  return Response.json({ message: "DB connected successfully" });
}
```

No authentication. Any HTTP client can confirm whether the database is reachable and responding. In a production environment this leaks infrastructure information (DB is MongoDB, is accessible, what the connection error message is if it fails).

**Fix:** Delete the file. If a health check is needed, add an authenticated version.

---

## HIGH Priority Findings

---

### FINDING 7 — Contact Form POST Has No Rate Limiting

**Severity:** High
**File read:** `src/app/api/contact-submissions/route.ts` (full, 224 lines)

The `POST` handler at line 19 processes form submissions with no call to `rateLimitCheck()`. Every other mutation endpoint in the codebase applies rate limiting. The contact form accepts public submissions with no restriction on frequency.

**Risk:** Automated submission can fill the `ContactSubmission` collection with arbitrary data and generate unbounded email notifications if email alerting is added later.

**For comparison — what other routes do at the top of their POST handler:**
```typescript
const clientIP = getClientIP(req);
const limitInfo = rateLimitCheck(clientIP, {
  maxRequests: 5,
  windowMs: 15 * 60 * 1000,
  keyPrefix: "contact_form",
});
if (!limitInfo.allowed) {
  return createRateLimitResponse(limitInfo);
}
```

**Fix:** Add the standard rate limit block. Suggested: 5 per 15 minutes per IP, using `keyPrefix: "contact_form"`.

---

### FINDING 8 — Forgot-Password Has No Rate Limiting

**Severity:** High
**File read:** `src/app/api/agent/forgot-password/route.ts` (full, 37 lines)

```typescript
export async function POST(req: Request): Promise<Response> {
  await connectDB();
  const { email }: ForgotPasswordBody = await req.json();
  // ← No rate limit. Processing begins immediately.
  const user = await User.findOne({ email, role: "agent" });
```

This is the only auth-sensitive POST route in the codebase without rate limiting.

**Risks:**
- An attacker can use this to send reset emails to arbitrary addresses repeatedly (email spam vector)
- The same-response pattern (`"If email exists, reset link sent"`) prevents enumeration correctly, but does not prevent the email sending itself from being triggered repeatedly for known emails

**Fix:** Add rate limiting at the top of the handler. Suggested: 5 per 15 minutes per IP, `keyPrefix: "forgot_password"`.

---

### FINDING 9 — Agent PUT Spreads Raw Body — Ownership Transfer Risk

**Severity:** High
**File read:** `src/app/api/agent/properties/[id]/route.ts` (full, 146 lines)

**POST handler (correct — uses sanitizer):**
```typescript
const body: PropertyRequestBody = await req.json();
const data = sanitizePropertyInput(body);  // ← Whitelist filter applied
```

**PUT handler (incorrect — raw body spread):**
```typescript
const body: PropertyUpdateBody = await req.json();  // ← No sanitization

const property = await Property.findOneAndUpdate(
  { _id: new mongoose.Types.ObjectId(id), agentId: userId },  // ← Ownership checked HERE
  {
    ...body,        // ← Raw body spread AFTER ownership check
    status: "approved",
  },
  { new: true }
);
```

The `findOneAndUpdate` query filter correctly validates ownership before updating. However, the update payload itself is `...body` — whatever the agent sent. If an agent sends `{ agentId: "some_other_agent_id" }` in the body, the update will change the `agentId` field of their own property to point to another agent. The ownership check does not prevent mutation of the `agentId` field in the update document.

Additionally, an agent can inject any other schema field through the update body.

**Fix:** Run `body` through `sanitizePropertyInput()` before spreading into the update. The sanitizer in `route.ts` (same file) already exists — it just isn't called in PUT. Also explicitly exclude `agentId` from the allowed fields list in that sanitizer.

---

### FINDING 10 — Password Reset Token Stored in Plaintext

**Severity:** High
**Files read:** `src/app/api/agent/forgot-password/route.ts` (full), `src/app/api/agent/reset-password/route.ts` (full)

**forgot-password route (lines 23–27):**
```typescript
const token = crypto.randomBytes(32).toString("hex");
user.resetToken = token;          // ← Raw token stored in MongoDB
user.resetTokenExpiry = new Date(Date.now() + 1000 * 60 * 15);
await user.save();
const resetLink = `${process.env.NEXT_PUBLIC_APP_URL}reset-password?token=${token}`;
await sendResetEmail(user.email, resetLink);
```

**reset-password route (lines 14–17):**
```typescript
const user = await User.findOne({
  resetToken: token,   // ← Raw token compared directly against DB value
  resetTokenExpiry: { $gt: Date.now() },
});
```

**Problem:** If the database is breached, all active (unexpired) reset tokens are exposed in plaintext. An attacker with DB read access can reset any agent's password within the 15-minute window.

**Correct pattern (not currently used):**
- Generate raw token → send in email link
- Store `sha256(rawToken)` in DB
- On verify: hash the incoming token, compare to stored hash

**Fix:**
1. In `forgot-password/route.ts`: `user.resetToken = crypto.createHash('sha256').update(token).digest('hex');`
2. In `reset-password/route.ts`: hash the incoming `token` parameter before the `findOne` query

---

### FINDING 11 — Agent Signup Skips Password Strength Validation

**Severity:** High
**File read:** `src/app/api/agent/signup/route.ts` (full, 113 lines)

**What it checks (lines 53–58):**
```typescript
if (password !== confirmPassword) {
  return Response.json({ error: "Passwords do not match" }, { status: 400 });
}
```

**What it does NOT check:** `validatePasswordStrength(password)` from `src/lib/validation.ts`, which requires minimum 8 characters, uppercase, lowercase, and a digit. Buyers have this applied at signup. Agents do not.

A password of `"a"` is accepted for an agent account.

**Fix:** Call `validatePasswordStrength(password)` after the `confirmPassword` check and before hashing.

---

### FINDING 12 — Password Reset Accepts Any Password

**Severity:** High
**File read:** `src/app/api/agent/reset-password/route.ts` (full, 36 lines)

```typescript
if (!user) {
  return Response.json({ error: "Invalid or expired token" }, { status: 400 });
}
user.password = await bcrypt.hash(password, 10);  // ← No strength check before this
```

Any password including `"a"` is accepted as a reset password. This is the only code path where agents can set their own passwords (the signup path also has this gap — see Finding 11).

**Fix:** Call `validatePasswordStrength(password)` before the bcrypt hash line.

---

### FINDING 13 — N+1 Query in Agents Export

**Severity:** High
**File read:** `src/app/api/admin/agents/export/route.ts` (full, 75 lines)

**Lines 32–49:**
```typescript
const agentExportData: AgentExportData[] = [];

for (const agent of agents) {
  const propertiesCount = await Property.countDocuments({
    agentId: agent._id as any,   // ← One DB query per agent
  });
  agentExportData.push({ ...agent, propertiesCount });
}
```

With N agents, this is N+1 database queries (1 for agents, N for counts). This is the only confirmed N+1 in the API layer.

**Fix:** Replace the loop with a single aggregation:
```typescript
const propertyCounts = await Property.aggregate([
  { $group: { _id: "$agentId", count: { $sum: 1 } } }
]);
const countMap = Object.fromEntries(propertyCounts.map(r => [r._id.toString(), r.count]));
// Then map agents with countMap[agent._id.toString()] ?? 0
```

---

### FINDING 14 — N+1 Favorite Check Per Property Card on Mount

**Severity:** High
**File read:** `src/components/PropertyCard.tsx` (full, 207 lines)

**Lines 60–84:**
```typescript
useEffect((): void => {
  if (user && isBuyer && !isFavoritedByUser) {
    checkFavoriteStatus();  // ← Fires for each card
  }
}, [user, isBuyer, _id, isFavoritedByUser]);

const checkFavoriteStatus = async (): Promise<void> => {
  if (!_id) return;
  const res = await fetch(`/api/buyer/favorites/${_id}`, { method: "GET" });
  // ...
};
```

When a buyer visits the listings page with 30 property cards, 30 parallel `GET /api/buyer/favorites/${id}` requests fire simultaneously. Each hits the DB. The `GET /api/buyer/favorites/[id]` route does `Favorite.findOne({ buyerId, propertyId })` per call.

There is a `/api/buyer/favorites/check` POST endpoint that also accepts a single ID — not a batch. There is no batch endpoint.

**Fix:** Create `POST /api/buyer/favorites/batch-check` accepting `{ propertyIds: string[] }` returning a map of `{ [id]: boolean }`. Call it once from `ListingsClient.tsx` after properties are fetched, passing all IDs. Inject the map into each `PropertyCard` via the `isFavoritedByUser` prop. Remove the per-card `useEffect` check.

---

### FINDING 15 — Subadmin Password Weaker Than Buyer Password

**Severity:** High
**File read:** `src/app/api/admin/subadmins/route.ts` (full, 132 lines)

**Subadmin creation (line 79):**
```typescript
if (password.length < 6) {
  return Response.json({ error: "Password must be at least 6 characters" }, { status: 400 });
}
```

**Buyer signup uses:**
```typescript
validatePasswordStrength(password)
// Requires: 8+ chars, 1 uppercase, 1 lowercase, 1 digit
```

Subadmins have read/write access to all agent data, all buyer data, contact submissions, and trash. Their password requirement is weaker than a buyer who can only manage their own favorites.

**Fix:** Apply `validatePasswordStrength()` to subadmin creation. Update the error message to explain the requirements.

---

## MEDIUM Priority Findings

---

### FINDING 16 — Dual bcrypt Dependencies

**Severity:** Medium
**File read:** `package.json` (full), `src/app/api/admin/change-password/route.ts` (full)

`package.json` lists both:
- `"bcrypt": "^6.0.0"` — used correctly in 6+ routes
- `"bcryptjs": "^3.0.3"` — appears only as an unused import in `change-password/route.ts`

`bcryptjs` was intended for the change-password route but was never wired up (Finding 4). The import exists, the `bcrypt` calls do not.

**Fix:** Remove `bcryptjs` from `package.json` after fixing Finding 4. Verify with a search that no other file imports `bcryptjs`.

---

### FINDING 17 — Three Logout Routes with Inconsistent Behavior

**Severity:** Medium
**Files read:** `src/app/api/auth/logout/route.ts` (full), `src/app/api/agent/logout/route.ts` (full), `src/app/(admin)/admin/dashboard/page.js` (full)

**`/api/auth/logout` (used by `AuthContext`):**
```typescript
cookieStore.delete("token");  // Clean deletion
```

**`/api/agent/logout` (used by admin dashboard logout button):**
```typescript
cookieStore.set("token", "", {
  sameSite: "lax",   // ← Different from all login routes which use "strict"
  expires: new Date(0),
});
```

**Admin dashboard logout (line 150–154):**
```typescript
const handleLogout = async () => {
  await fetch("/api/agent/logout", {  // ← Admin calls agent logout route
    method: "POST",
    credentials: "include",
  });
```

There is no `/api/admin/logout` route. The admin dashboard calls the agent logout route. That route uses `sameSite: "lax"` while every login route in the codebase sets `sameSite: "strict"`. Cookie deletion should match the cookie creation settings.

**Fix:** Create `/api/admin/logout` that uses `cookieStore.delete("token")` (same as `/api/auth/logout`). Update dashboard to call it.

---

### FINDING 18 — AuthContext Hits DB on Every Page Navigation

**Severity:** Medium
**File read:** `src/contexts/AuthContext.tsx` (full, 143 lines)

**Lines 44–46:**
```typescript
useEffect(() => {
  fetchUser();
}, [pathname]);  // ← Fires on every route change
```

`fetchUser()` calls `GET /api/auth/me`, which calls `getAuthUser()`, which calls `User.findById(decoded.id)` — a MongoDB query. Every client-side page navigation generates one DB read per logged-in user.

**Additional observation:** The fetch includes a cache-busting query string (`?t=${Date.now()}`) and explicit no-cache headers. This actively prevents any HTTP caching that might mitigate the issue.

**Impact at scale:** 100 concurrent users navigating between pages could generate hundreds of DB reads per minute from auth checks alone, before any real data queries.

**Fix (two options, pick one):**
1. Remove `pathname` from the dependency array. The user's auth state does not change on route change — only on login/logout. Let `refetchUser()` be called explicitly after login/logout instead.
2. Add a short in-memory TTL cache (60 seconds) in `AuthContext` so repeated navigations within a session don't re-hit the DB.

---

### FINDING 19 — Listings Page Has No Server-Side Filtering or Pagination

**Severity:** Medium
**Files read:** `src/components/ListingsClient.tsx` (full, 419 lines), `src/app/api/agent/properties/route.ts` (full, 202 lines)

**API route (lines 183–188):**
```typescript
const properties = await Property.find({
  status: "approved"
})
  .select("-description")
  .sort({ createdAt: -1 })
  .lean();
  // ← No .limit(), no .skip(), no filter params
```

**Client (lines 96–116, 298–338):**
```typescript
const res = await fetch(`/api/agent/properties`, {
  next: { revalidate: 60 },  // ← Has no effect on a client component fetch
});
// All 13 filter functions run client-side via useMemo
```

The `next: { revalidate: 60 }` option is a Next.js server-side fetch directive. Inside a `"use client"` component's `useEffect`, it is silently ignored. There is no caching.

Every buyer who visits `/listings` downloads the entire approved property catalog in one JSON payload, then filters it in the browser.

**Fix:** Add query parameters to `GET /api/agent/properties` (`district`, `priceMin`, `priceMax`, `propertyType`, `bedrooms`, `page`, `limit`). Build a Mongoose query from validated params. Move filter logic from `ListingsClient.tsx` to the route handler. Add `limit(20).skip(offset)`. On the client, pass URL search params to the API and implement pagination controls.

---

### FINDING 20 — Two Different Email Validation Regexes

**Severity:** Medium
**Files read:** `src/lib/validation.ts` (full), `src/app/api/contact-submissions/route.ts` (full)

**`src/lib/validation.ts` (line 21):**
```typescript
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
```

**`contact-submissions/route.ts` (lines 55–57):**
```typescript
const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
```

These have different behavior for edge-case emails (plus-addressing, subdomains, TLDs longer than 3 chars). The contact route does not import from `validation.ts` — it defines its own copy.

**Fix:** In `contact-submissions/route.ts`, import and use `isValidEmail` from `src/lib/validation.ts`. Delete the local regex.

---

### FINDING 21 — Internal Error Messages Leak via `details` Field in Admin Routes

**Severity:** Medium
**Files read:** `api/admin/trash/restore/route.ts`, `api/admin/trash/bulk-restore/route.ts`, `api/admin/trash/bulk-delete/route.ts`, `api/admin/trash/[id]/route.ts`, `api/admin/buyers/bulk-delete/route.ts`, `api/admin/agents/bulk-delete/route.ts`

All six routes include this pattern in their 500 error responses:
```typescript
return Response.json({
  error: "Failed to ...",
  details: err instanceof Error ? err.message : "Unknown error",
}, { status: 500 });
```

This exposes raw Node.js/Mongoose error messages (stack details, field names, constraint violations) to any admin-authenticated client. While admin access is required, these should still not return raw internal errors.

**Note:** `src/app/api/admin/agents/[id]/route.ts` also does this in the PATCH handler via `getErrorMessage(err)` in the response body.

**Fix:** Remove the `details` field from all 500 responses, or sanitize to a generic string.

---

## LOW Priority Findings

---

### FINDING 22 — Dead `checkAuth` Function in Admin Dashboard

**Severity:** Low
**File read:** `src/app/(admin)/admin/dashboard/page.js` (full, 649 lines)

**Lines 43–68:** A complete async `checkAuth` function is defined inside the `useEffect` body but is never called. The `useEffect` instead calls `checkAuthAndFetch()` (defined below via `useCallback`). The dead function is a copy of the same logic with different variable names.

```javascript
useEffect(() => {
  const checkAuth = async () => {
    // ... complete function body, never invoked
  };
  // checkAuth() is never called here
  checkAuthAndFetch();  // ← This is what actually runs
}, [router]);
```

**Fix:** Delete the dead `checkAuth` function from inside the `useEffect`.

---

### FINDING 23 — Favorite `mainImage` Never Populated on Creation

**Severity:** Low
**Files read:** `src/lib/models/Favorite.ts` (full), `src/app/api/buyer/favorites/route.ts` (full)

`Favorite` schema has `mainImage: { url: String, public_id: String }`. The POST handler that creates favorites contains:

```typescript
// TYPE FIX: mainImage doesn't exist in Property model, use images array if available
const favorite = await Favorite.create({
  buyerId: user._id,
  propertyId,
  propertyTitle: property.propertyTitle || "Untitled",
  // mainImage is never set
} as any);
```

The Property model stores images as `images: [String]` (URL strings). The Favorite schema expects `mainImage: { url, public_id }`. There is a mismatch in expected data shape.

**Fix:** When creating a favorite, map `property.images[0]` to `mainImage.url`. Leave `mainImage.public_id` empty or derive from the URL if needed. This enables the Favorite model to serve as a display cache without needing to re-fetch the property.

---

### FINDING 24 — Unused Production Dependencies

**Severity:** Low
**File read:** `package.json` (full), verified against all 41 API routes and lib files

| Package | Status |
|---------|--------|
| `bcryptjs` | Only an unused import in `change-password/route.ts`. Remove after fixing Finding 4. |
| `multer` | Not imported anywhere in the codebase. The upload route uses `req.formData()` (native). Remove. |
| `mongodb` | Listed alongside `mongoose`. Mongoose bundles its own driver. No direct `mongodb` imports found. Remove. |
| `google-auth-library` | Listed. Google OAuth is handled entirely by `next-auth` with `GoogleProvider`. No direct imports found. Remove. |
| `@types/mongoose` v5 | DevDependency. Actual mongoose runtime is v9. Major version mismatch. Remove and rely on mongoose's built-in types. |

**Fix:** After confirming with a codebase search, remove the above from `package.json`. Run `npm install` to update `package-lock.json`.

---

### FINDING 25 — All Admin UI Pages Are Plain JavaScript

**Severity:** Low
**Files confirmed as `.js`:** 13 files under `src/app/(admin)/admin/`

```
src/app/(admin)/admin/verifyProperties/page.js
src/app/(admin)/admin/verifyAgents/page.js
src/app/(admin)/admin/agents/page.js
src/app/(admin)/admin/agents/[id]/page.js
src/app/(admin)/admin/buyers/page.js
src/app/(admin)/admin/dashboard/page.js
src/app/(admin)/admin/subadmins/page.js
src/app/(admin)/admin/settings/page.js
src/app/(admin)/admin/trash/page.js
src/app/(admin)/admin/login/page.js
src/app/(admin)/admin/login/layout.js
src/app/layout.js
src/app/(buyer)/layout.js
```

All API routes and lib utilities are TypeScript. These 13 files have no type checking, which creates a gap for the highest-privilege UI surface in the application.

**Fix:** Rename to `.tsx`. Add prop types and state type annotations incrementally. This is low urgency because these pages only render after a successful auth check at the API layer.

---

### FINDING 26 — CSP Headers Configured Only in Dead Middleware

**Severity:** Low
**Files read:** `src/lib/middleware.ts` (dead), `next.config.mjs` (full)

The `Content-Security-Policy` header is defined in `src/lib/middleware.ts` (which never runs). `next.config.mjs` sets 5 other security headers correctly but does not include a CSP.

**What `next.config.mjs` does set (confirmed applied):**
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: geolocation=(), microphone=(), camera=()`

**What is missing:**
- `Content-Security-Policy` — not in `next.config.mjs`
- `Strict-Transport-Security (HSTS)` — not anywhere

**Fix:** After moving the middleware to `src/middleware.ts` (Finding 1), the CSP headers will start applying. Additionally, add HSTS to `next.config.mjs`.

---

### FINDING 27 — `next: { revalidate: 60 }` Has No Effect

**Severity:** Low
**File read:** `src/components/ListingsClient.tsx` (full, lines 98–103)

```typescript
const res = await fetch(
  `/api/agent/properties`,
  {
    next: { revalidate: 60 },  // ← No effect here
  }
);
```

`next: { revalidate }` is a Next.js extension to the `fetch` API that enables ISR caching. It only functions in **server components** and **Route Handlers**. This fetch runs inside `useEffect` in a `"use client"` component. The option is silently ignored by the browser's native `fetch`.

This means every mount of `ListingsClient` fires a fresh uncached request to the API.

**Fix:** Addressed by implementing server-side filtering (Finding 19). If a quick win is needed before that: add `Cache-Control: s-maxage=60` response header to `GET /api/agent/properties` to enable CDN-level caching.

---

## What Is Solid — Do Not Touch Unless Necessary

These areas were fully read and have no issues requiring fixes.

| Area | Files | Why It's Solid |
|------|-------|----------------|
| JWT implementation | `src/lib/auth.ts` | `issuer`, `audience`, `jti` all correct. `verifyToken` returns null on failure without leaking error details. |
| User schema & indexes | `src/lib/models/User.ts` | Indexes match query patterns. Soft-delete fields indexed. Password excluded from queries via `.select("-password")` consistently. |
| Property schema & indexes | `src/lib/models/Property.ts` | 9 indexes covering all filter patterns. Compound indexes for common combinations. Only the enum (Finding 5) needs updating. |
| Google OAuth via NextAuth | `src/lib/nextAuthOptions.ts` | `signIn` callback blocks new account creation via OAuth, blocks admins from Google login flow. Role is passed through JWT correctly. |
| Ownership checks (agent property routes) | `api/agent/properties/[id]/route.ts` | GET and DELETE use `findOne({ _id, agentId: userId })` — correct. PUT is the exception (Finding 9). |
| Cookie security flags | All login routes | `httpOnly: true`, `sameSite: "strict"`, `secure: process.env.NODE_ENV === "production"`, matching `maxAge` between token and cookie. Consistent across agent, buyer, admin, subadmin. |
| Soft-delete and trash system | `api/admin/trash/*`, User schema | Pattern is well-implemented. Restore checks `isDeleted` before restoring. Permanent delete cleans up Cloudinary images. Query pattern `{ isDeleted: { $ne: true } }` is correct for handling missing field. |
| Input sanitization utility | `src/lib/validation.ts` | `sanitizeInput`, `isValidEmail`, `isValidPhone`, `isValidCEANumber`, `validatePasswordStrength`, `validateBuyerSignup` are all present and correct. The gap is in their inconsistent use across routes. |
| Buyer signup validation | `api/buyer/signup/route.ts` | Uses `validateBuyerSignup` from validation utility. Complete email, name, password strength, and confirmation checks applied. |
| Favorites ownership | `api/buyer/favorites/[id]/route.ts` | DELETE uses `findOneAndDelete({ buyerId: user._id, propertyId: id })` — buyer can only delete their own favorites. |
| Subadmin role segregation | `api/admin/subadmins/*` | All subadmin management routes correctly restrict to `super_admin` via `getAuthenticatedAdmin("super_admin")`. Subadmins cannot manage other subadmins. |
| Rate limiting pattern | `src/lib/rateLimiter.ts` | Pattern is correct. Known limitations (in-memory, not distributed) are documented. The implementation works correctly for single-instance deployments. |

---

## Implementation Order

Execute in this sequence to minimize risk of breaking working functionality.

| Step | Finding # | Fix Summary | Files Touched |
|------|-----------|-------------|---------------|
| 1 | #1 | Create `src/middleware.ts` | `src/middleware.ts` (new file) |
| 2 | #2 | Add auth guard to upload route | `api/upload/route.ts` |
| 3 | #3 | bcrypt for super admin login | `api/admin/login/route.ts` |
| 4 | #5 | Add `PENDING` to `PropertyStatus` enum; set as default; add PATCH handler | `models/Property.ts`, `api/admin/properties/[id]/route.ts` |
| 5 | #7 | Rate limit contact form POST | `api/contact-submissions/route.ts` |
| 6 | #8 | Rate limit forgot-password POST | `api/agent/forgot-password/route.ts` |
| 7 | #9 | Sanitize agent property PUT body; block `agentId` injection | `api/agent/properties/[id]/route.ts` |
| 8 | #10 | Hash reset token before storing in DB | `api/agent/forgot-password/route.ts`, `api/agent/reset-password/route.ts` |
| 9 | #11 | Password strength check on agent signup | `api/agent/signup/route.ts` |
| 10 | #12 | Password strength check on password reset | `api/agent/reset-password/route.ts` |
| 11 | #4 | Migrate super admin credential to MongoDB; remove `process.env` mutation | `api/admin/change-password/route.ts`, `api/admin/login/route.ts`, User model |
| 12 | #13 | Replace per-agent loop with `$group` aggregation in export | `api/admin/agents/export/route.ts` |
| 13 | #14 | Add batch favorites check endpoint; remove per-card `useEffect` | `api/buyer/favorites/batch-check/route.ts` (new), `components/PropertyCard.tsx`, `components/ListingsClient.tsx` |
| 14 | #15 | Apply `validatePasswordStrength` to subadmin creation | `api/admin/subadmins/route.ts` |
| 15 | #6 | Delete `api/test-db/route.ts` | `api/test-db/route.ts` (delete) |
| 16 | #17 | Create admin logout route; fix dashboard logout call | `api/admin/logout/route.ts` (new), `admin/dashboard/page.js` |
| 17 | #18 | Remove `pathname` from `AuthContext` dependency array | `contexts/AuthContext.tsx` |
| 18 | #19 | Server-side filtering and pagination on listings | `api/agent/properties/route.ts`, `components/ListingsClient.tsx` |
| 19 | #20 | Import `isValidEmail` in contact-submissions route | `api/contact-submissions/route.ts` |
| 20 | #21 | Remove `details` field from admin 500 responses | 6 admin route files |
| 21 | #22 | Remove dead `checkAuth` function from dashboard | `admin/dashboard/page.js` |
| 22 | #16, #24 | Remove unused packages | `package.json` |
| 23 | #26 | Add HSTS to `next.config.mjs` | `next.config.mjs` |
| 24 | #23 | Populate `mainImage` on favorite creation | `api/buyer/favorites/route.ts` |
| 25 | #25 | Convert admin JS pages to TypeScript | All `src/app/(admin)/admin/**/*.js` |

---

## Environment Variables Referenced

These env vars are used in the critical auth paths. Confirm all are set before deploying fixes.

| Variable | Used In | Required |
|----------|---------|----------|
| `JWT_SECRET` | `src/lib/auth.ts` | Yes — throws if missing |
| `MONGO_URI` | `src/lib/db.ts` | Yes — throws if missing |
| `ADMIN_EMAIL` | `api/admin/login/route.ts` | Yes — super admin login |
| `ADMIN_PASSWORD` | `api/admin/login/route.ts`, `api/admin/change-password/route.ts` | Yes — will be replaced by Finding 4 fix |
| `GOOGLE_CLIENT_ID` | `src/lib/nextAuthOptions.ts` | Yes for Google OAuth |
| `GOOGLE_CLIENT_SECRET` | `src/lib/nextAuthOptions.ts` | Yes for Google OAuth |
| `NEXTAUTH_SECRET` | `src/lib/nextAuthOptions.ts` | Yes for NextAuth |
| `CLOUDINARY_CLOUD_NAME` | `src/lib/cloudinary.ts` | Yes |
| `CLOUDINARY_API_KEY` | `src/lib/cloudinary.ts` | Yes |
| `CLOUDINARY_API_SECRET` | `src/lib/cloudinary.ts` | Yes |
| `EMAIL_USER` | `src/lib/email/sendResetEmail.ts` | Yes for password reset emails |
| `NEXT_PUBLIC_APP_URL` | `api/agent/forgot-password/route.ts` | Yes — used to build reset link |
| `CONTACT_EMAIL` | `api/contact-form-info/route.ts` | Optional — falls back to `contact@sglanded.com` |
| `CONTACT_PHONE` | `api/contact-form-info/route.ts` | Optional — falls back to placeholder |

---

*End of audit. Total findings: 27. Critical: 6. High: 9. Medium: 6. Low: 6.*
