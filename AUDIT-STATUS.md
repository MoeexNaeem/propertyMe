# Audit implementation status (vs. [AUDIT.md](./AUDIT.md))

*Generated from a read of `AUDIT.md` and cross-check against the current codebase (April 25, 2026).*

The original audit lists **27 findings** (6 Critical, 9 High, 6 Medium, 6 Low). All are implemented in the repo; optional polish is noted at the end.

---

## Summary

| Status | Count |
|--------|------:|
| Addressed (done or superseded by an equivalent fix) | 27 |
| Partially addressed | 0 |
| Open / follow-up | 0 (optional polish only) |

---

## Done (implemented or equivalent)

| # | Severity | Topic | Notes |
|---|----------|--------|--------|
| 1 | CRITICAL | Edge auth + CSP | **Not** `src/middleware.ts` as written in the audit. The app uses **Next.js 16+ [`src/proxy.ts`](./src/proxy.ts)** with [`src/lib/edgeAuthProxy.ts`](./src/lib/edgeAuthProxy.ts) (documented replacement for `middleware`). Route protection and CSP run at the edge via this path. |
| 2 | CRITICAL | Upload auth | [`api/upload/route.ts`](./src/app/api/upload/route.ts) calls `getAuthUser()` before processing uploads. |
| 3 | CRITICAL | Super admin password | [`api/admin/login/route.ts`](./src/app/api/admin/login/route.ts) uses `bcrypt.compare` against a DB `super_admin` user (bootstrap may still read `ADMIN_PASSWORD` once to create the user). |
| 4 | CRITICAL | Admin password change persists | [`api/admin/change-password/route.ts`](./src/app/api/admin/change-password/route.ts) uses bcrypt and updates the super admin document in MongoDB (no `process.env` mutation). |
| 5 | CRITICAL | Property verification | [`Property.ts`](./src/lib/models/Property.ts) has `PENDING` / `REJECTED`, default `PENDING`. [`api/admin/properties/[id]/route.ts`](./src/app/api/admin/properties/[id]/route.ts) implements `PATCH` for approve/reject. |
| 6 | CRITICAL | Public `test-db` | Route removed (no `api/test-db` in tree). |
| 7 | HIGH | Contact rate limiting | [`api/contact-submissions/route.ts`](./src/app/api/contact-submissions/route.ts) uses `rateLimitCheck`. |
| 8 | HIGH | Forgot-password rate limiting | [`api/agent/forgot-password/route.ts`](./src/app/api/agent/forgot-password/route.ts) uses `rateLimitCheck`. |
| 9 | HIGH | Agent `PUT` sanitization | [`api/agent/properties/[id]/route.ts`](./src/app/api/agent/properties/[id]/route.ts) runs `sanitizePropertyInput` on updates; `agentId` is not in the allow list. |
| 10 | HIGH | Reset token hashing | Token stored and verified with SHA-256 in forgot/reset password routes. |
| 11 | HIGH | Agent signup password strength | [`api/agent/signup/route.ts`](./src/app/api/agent/signup/route.ts) uses `validatePasswordStrength`. |
| 12 | HIGH | Reset password strength | [`api/agent/reset-password/route.ts`](./src/app/api/agent/reset-password/route.ts) uses `validatePasswordStrength`. |
| 13 | HIGH | Agents export N+1 | [`api/admin/agents/export/route.ts`](./src/app/api/admin/agents/export/route.ts) uses `Property.aggregate` for counts. |
| 14 | HIGH | Favorites N+1 on cards | [`api/buyer/favorites/batch-check/route.ts`](./src/app/api/buyer/favorites/batch-check/route.ts) exists; [`ListingsClient.tsx`](./src/components/ListingsClient.tsx) / [`PropertyCard.tsx`](./src/components/PropertyCard.tsx) use batch flow. |
| 15 | HIGH | Subadmin password strength | [`api/admin/subadmins/route.ts`](./src/app/api/admin/subadmins/route.ts) uses `validatePasswordStrength`. |
| 16 | MEDIUM | Dual bcrypt | `package.json` has only `bcrypt` (no `bcryptjs`). |
| 17 | MEDIUM | Logout consistency | [`api/admin/logout`](./src/app/api/admin/logout) exists; admin [`dashboard`](./src/app/(admin)/admin/dashboard/page.tsx) calls `/api/admin/logout`. |
| 18 | MEDIUM | AuthContext DB on every navigation | [`AuthContext.tsx`](./src/contexts/AuthContext.tsx) runs `fetchUser` in `useEffect` with an **empty dependency array** (mount only), not per `pathname`. |
| 19 | MEDIUM | Listings filtering / pagination | [`GET /api/agent/properties`](./src/app/api/agent/properties/route.ts) supports query params (district, type, bedrooms/bathrooms min, price range, `page`, `limit`) with `skip`/`limit` and `total`. |
| 20 | MEDIUM | Duplicate email regex | [`api/contact-submissions/route.ts`](./src/app/api/contact-submissions/route.ts) imports `isValidEmail` from `validation.ts`. |
| 21 | MEDIUM | Internal errors in `details` on 500s | Admin routes no longer return `details` with raw error text; failures are logged with `console.error` only. Updated files include trash bulk-delete, trash `[id]`, [`buyers/[id]`](./src/app/api/admin/buyers/[id]/route.ts), and [`agents/[id]`](./src/app/api/admin/agents/[id]/route.ts) (PATCH/DELETE). |
| 22 | LOW | Dead `checkAuth` in dashboard | Current [`dashboard/page.tsx`](./src/app/(admin)/admin/dashboard/page.tsx) uses `checkAuthAndFetch` only (no dead inner `checkAuth`). |
| 23 | LOW | Favorite `mainImage` | [`api/buyer/favorites/route.ts`](./src/app/api/buyer/favorites/route.ts) sets `mainImage` from property images when creating a favorite. |
| 24 | LOW | Unused dependencies | Current `package.json` no longer lists `bcryptjs`, `multer`, `mongodb`, `google-auth-library`, or mismatched `@types/mongoose` as in the audit. |
| 25 | LOW | Admin UI in JavaScript | Admin routes under `src/app/(admin)/admin/` are **`.tsx`** (and root app layouts are TypeScript). Some files still use `// @ts-nocheck` — stricter typing is optional follow-up. |
| 26 | LOW | CSP + HSTS | **HSTS** is set in [`next.config.mjs`](./next.config.mjs). **CSP** is applied in the edge layer via [`edgeAuthProxy.ts`](./src/lib/edgeAuthProxy.ts) (used from `proxy.ts`), not only in a dead `lib/middleware` file. |
| 27 | LOW | `next: { revalidate }` on client fetch | No `revalidate` on the client listings fetch; combined with server-side listing API above. |

---

## Optional / documentation drift

- **AUDIT.md Finding 1** still says to add `src/middleware.ts`. The project implements the same intent with **`src/proxy.ts`** (Next 16+). Consider adding a one-line note to [AUDIT.md](./AUDIT.md) so future readers do not search for a non-existent `middleware` file.
- **Finding 25:** Files are `.tsx`, but not all have full strict typing; removing `@ts-nocheck` and adding types incrementally is polish, not a functional gap.

---

## Quick mapping to original severity counts

- **Critical (6):** All six have corresponding fixes in code (with #1 implemented as `proxy` + `edgeAuthProxy`, not root `middleware.ts`).
- **High (9):** All nine addressed.
- **Medium (6):** All six done (including **#21**).
- **Low (6):** All six addressed, with #25+ typing as optional follow-up.

---

*When you change behavior or routes, re-verify against [AUDIT.md](./AUDIT.md) and update this file if you use it as a tracking checklist.*
