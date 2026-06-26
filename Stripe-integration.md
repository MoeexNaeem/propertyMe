# Stripe Integration — Full Documentation

> **Last updated:** May 9, 2026  
> **Scope:** Agent subscription billing (Standard & Pro plans)  
> **Mode:** Stripe Hosted Checkout (redirect-based, no embedded card form)

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [File Map](#file-map)
3. [Environment Variables](#environment-variables)
4. [Plans & Pricing](#plans--pricing)
5. [Database Schema](#database-schema)
6. [Payment Flow — Step by Step](#payment-flow--step-by-step)
7. [Webhook Handling](#webhook-handling)
8. [Plan Limit Enforcement](#plan-limit-enforcement)
9. [Frontend Components](#frontend-components)
10. [Current Status](#current-status)
11. [What's Left — End-to-End Checklist](#whats-left--end-to-end-checklist)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Agent (Browser)                          │
│                                                                 │
│   /pricing  →  /signup?plan=X  →  /agent/billing               │
└────────────────────┬────────────────────────────────────────────┘
                     │  HTTP
          ┌──────────▼──────────┐
          │    Next.js App      │
          │                     │
          │  /api/stripe/       │
          │    create-checkout  │◄──────── Creates Stripe Customer
          │    create-portal    │          & Checkout Session
          │    session-status   │◄──────── Instant post-redirect sync
          │                     │
          │  /api/webhooks/     │
          │    stripe           │◄──────── Async event sync
          └──────────┬──────────┘
                     │  Stripe SDK (server-side only)
          ┌──────────▼──────────┐
          │    Stripe API       │
          │  (Hosted Checkout   │
          │   + Customer Portal)│
          └──────────┬──────────┘
                     │  Webhook events
          ┌──────────▼──────────┐
          │   MongoDB (Mongoose) │
          │                     │
          │  User (subscription │
          │    fields)          │
          │  StripeEvent        │
          │  (idempotency log)  │
          └─────────────────────┘
```

**Key architectural decisions:**

| Decision | Rationale |
|---|---|
| Stripe Hosted Checkout (redirect) | PCI-compliant; no card data touches the app server |
| Dual confirmation (session-status + webhook) | Prevents stale UI on redirect-back; webhooks provide the async safety net |
| Stripe Customer created lazily | Agents who stay on Starter never touch Stripe at all |
| Plan data on the `User` document | Fast lookups; no extra join; historical data lives only in Stripe Dashboard |
| Lazy Stripe singleton (Proxy-based) | App builds cleanly in CI without `STRIPE_SECRET_KEY` set |
| Plan limits enforced server-side only | Client cannot bypass; `403 + upgradeRequired: true` is the authority |

---

## File Map

### Core Library

| File | Purpose |
|---|---|
| `src/lib/stripe.ts` | Stripe singleton, `PLAN_PRICE_IDS`, `PLAN_LIMITS`, `PLAN_LABELS` |
| `src/lib/models/User.ts` | Mongoose User model — holds all subscription fields |
| `src/lib/models/StripeEvent.ts` | MongoDB collection for webhook idempotency (30-day TTL) |

### API Routes

| File | Purpose |
|---|---|
| `src/app/api/stripe/create-checkout/route.ts` | Creates a Stripe Checkout Session (subscription mode) |
| `src/app/api/stripe/create-portal/route.ts` | Creates a Stripe Customer Portal session |
| `src/app/api/stripe/session-status/route.ts` | Verifies a completed checkout session and syncs plan to DB |
| `src/app/api/webhooks/stripe/route.ts` | Handles all inbound Stripe webhook events |
| `src/app/api/admin/stripe/health/route.ts` | Admin diagnostic — verifies env vars, secret key, price IDs |
| `src/app/api/agent/properties/route.ts` | Enforces plan listing limits on `POST` |
| `src/app/api/auth/me/route.ts` | Returns subscription fields to the client |

### Frontend

| File | Purpose |
|---|---|
| `src/app/(agent)/agent/billing/page.tsx` | Agent billing UI — plan cards, upgrade CTA, manage billing |
| `src/app/(public)/pricing/page.tsx` | Public pricing page — plan comparison, FAQ, auth modal |
| `src/components/PricingSection.tsx` | Simplified pricing embed on the homepage |
| `src/app/(auth)/signup/page.tsx` | Signup flow — reads `?plan=` to auto-trigger checkout |

### Config & Docs

| File | Purpose |
|---|---|
| `.env.example` | Documents all 5 required Stripe environment variables |
| `STRIPE_SETUP.md` | Step-by-step setup guide for Stripe configuration |

---

## Environment Variables

All five variables must be set. The app returns a `503` on any Stripe route if `STRIPE_SECRET_KEY` is missing.

| Variable | Example Value | Required | Notes |
|---|---|---|---|
| `STRIPE_SECRET_KEY` | `sk_test_…` / `sk_live_…` | Yes | Server-side only — never expose to client |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_test_…` / `pk_live_…` | Declared | Currently unused — no Stripe.js Elements in the app |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` | Yes | Required for HMAC webhook signature verification |
| `STRIPE_STANDARD_PRICE_ID` | `price_…` | Yes | Recurring price ID for Standard plan in Stripe Dashboard |
| `STRIPE_PRO_PRICE_ID` | `price_…` | Yes | Recurring price ID for Pro plan in Stripe Dashboard |
| `NEXT_PUBLIC_APP_URL` | `https://yourdomain.com` | Yes | Used for `success_url`, `cancel_url`, and portal return URL |

> **Warning:** `NEXT_PUBLIC_APP_URL` defaults to `http://localhost:8080` in the checkout/portal routes if not set. In production this will produce broken redirect URLs.

---

## Plans & Pricing

| Plan | Monthly Price | Listing Limit | Stripe Involved |
|---|---|---|---|
| **Starter** | Free | 3 listings | No — never touches Stripe |
| **Standard** | S$49/month* | 10 listings | Yes — `STRIPE_STANDARD_PRICE_ID` |
| **Pro** | S$99/month* | Unlimited | Yes — `STRIPE_PRO_PRICE_ID` |

> `*` **These prices are placeholders.** The pricing UI contains the footnote: *"Placeholder prices — confirm with Angel before going live."* The amounts shown in the UI must match what is configured as the recurring price in the Stripe Dashboard.

---

## Database Schema

The app uses **Mongoose + MongoDB** (not Prisma). All Stripe/subscription data is stored directly on the `User` document:

```typescript
// src/lib/models/User.ts — subscription fields (agent-only)
plan?: "starter" | "standard" | "pro";
subscriptionStatus?: "active" | "inactive" | "past_due" | "canceled" | "trialing";
stripeCustomerId?: string;     // sparse index
stripeSubscriptionId?: string;
currentPeriodEnd?: Date;
cancelAtPeriodEnd?: boolean;
```

**Indexes:**
- `stripeCustomerId: 1` — sparse (only agents who have upgraded)
- `plan: 1`

**StripeEvent collection** — separate model for idempotency:
- `eventId` — unique index (Stripe event ID like `evt_…`)
- `receivedAt` — TTL index, documents auto-deleted after 30 days

---

## Payment Flow — Step by Step

### A. New Subscription (Checkout)

```
1.  Agent visits /agent/billing
2.  Sees three plan cards: Starter (current), Standard, Pro
3.  Clicks "Upgrade to Standard" or "Upgrade to Pro"
4.  handleUpgrade() → POST /api/stripe/create-checkout { plan: "standard"|"pro" }

5.  Server (create-checkout):
    a. Authenticates agent via session cookie
    b. Checks if agent already has stripeCustomerId
       → If not: stripe.customers.create({ email, name }) → saves to User.stripeCustomerId
    c. stripe.checkout.sessions.create({
         customer: agent.stripeCustomerId,
         mode: "subscription",
         line_items: [{ price: PLAN_PRICE_IDS[plan], quantity: 1 }],
         success_url: `${APP_URL}/agent/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
         cancel_url: `${APP_URL}/agent/billing?canceled=true`,
       })
    d. Returns { url: session.url } to client

6.  Client: window.location.href = session.url
    → Agent is redirected to Stripe's hosted checkout page

7.  Agent enters card details on Stripe's domain (no card data touches the app)

8.  Stripe redirects back to:
    /agent/billing?success=true&session_id=cs_XXXXX

9.  Client reads ?session_id → calls verifyCheckoutSession()
    → GET /api/stripe/session-status?session_id=cs_XXXXX

10. Server (session-status):
    a. stripe.checkout.sessions.retrieve(session_id, { expand: ["subscription"] })
    b. Verifies session.payment_status === "paid"
    c. findByIdAndUpdate(agentId, { plan, subscriptionStatus, stripeSubscriptionId,
                                    currentPeriodEnd, cancelAtPeriodEnd })
    d. Returns updated subscription data

11. Client: fetchUser() refreshes UI from /api/auth/me
    → Agent sees updated plan badge and status immediately

12. Within seconds: Stripe fires checkout.session.completed webhook → also syncs (idempotent)
```

### B. Manage / Cancel Subscription (Customer Portal)

```
1.  Agent clicks "Manage Billing" (visible only if stripeCustomerId exists)
2.  handleManageBilling() → POST /api/stripe/create-portal

3.  Server:
    stripe.billingPortal.sessions.create({
      customer: agent.stripeCustomerId,
      return_url: `${APP_URL}/agent/billing`,
    })
    Returns { url }

4.  Client: window.location.href = portalUrl
    → Stripe Customer Portal opens (hosted by Stripe)

5.  Agent can: cancel, resume cancellation, upgrade/downgrade, update payment method

6.  On any change, Stripe fires webhooks → synced back to User document automatically
```

### C. Post-Signup Auto-Checkout

```
1.  User arrives at /pricing or homepage PricingSection
2.  Clicks "Get Started" on Standard or Pro (not logged in)
3.  Redirected to /signup?plan=standard (or ?plan=pro)

4.  Signup page reads ?plan param and stores it
5.  User completes signup form → account created → auto-logged in

6.  Signup page immediately POSTs to /api/stripe/create-checkout
7.  Redirected to Stripe Checkout — seamless flow from discovery to payment
```

---

## Webhook Handling

**Endpoint:** `POST /api/webhooks/stripe`

### Signature Verification

The route reads the **raw request body** using `req.text()` — this is critical. Using `req.json()` would parse the body and break Stripe's HMAC signature check.

```
stripe.webhooks.constructEvent(rawBody, stripe-signature header, STRIPE_WEBHOOK_SECRET)
```

If verification fails → returns `400`.

### Idempotency Guard

Before processing any event, the handler attempts to insert the event ID into the `StripeEvent` collection. MongoDB's unique index on `eventId` ensures that if the same event is delivered twice (Stripe retries on non-2xx), it is silently deduplicated — the handler returns `200` immediately without reprocessing.

### Events Handled

| Stripe Event | Action |
|---|---|
| `checkout.session.completed` | Sets `plan`, `subscriptionStatus: "active"`, `stripeSubscriptionId`, `currentPeriodEnd`, `cancelAtPeriodEnd` on User |
| `customer.subscription.created` | `applySubscription()` → updates plan + status |
| `customer.subscription.updated` | `applySubscription()` → handles plan changes and cancel-at-period-end toggles |
| `customer.subscription.deleted` | Reverts to `plan: "starter"`, `subscriptionStatus: "canceled"`, clears `stripeSubscriptionId` |
| `invoice.payment_succeeded` | Retrieves subscription → bumps `currentPeriodEnd` (renewal) |
| `invoice.payment_failed` | Sets `subscriptionStatus: "past_due"` |

### Stripe → App Status Map

| Stripe Status | App Status |
|---|---|
| `active` | `active` |
| `past_due` | `past_due` |
| `canceled` | `canceled` |
| `trialing` | `trialing` |
| anything else | `inactive` |

---

## Plan Limit Enforcement

Enforced **server-side** in `src/app/api/agent/properties/route.ts` on every `POST` (new listing):

```
1. Fetch agent's current plan from User document
2. Count agent's existing active listings
3. Compare against PLAN_LIMITS[plan] from src/lib/stripe.ts
   → Starter: 3 | Standard: 10 | Pro: Infinity
4. If at limit → return 403 { error: "...", upgradeRequired: true }
5. Client reads upgradeRequired: true → shows upgrade prompt
```

The client UI respects this, but the server is the sole authority — there is no client-side bypass possible.

---

## Frontend Components

### `/agent/billing` — Agent Billing Page

- Fetches subscription state from `/api/auth/me` on mount
- Renders three `PlanCard` components: Starter, Standard, Pro
- **On return from Stripe (`?success=true&session_id=...`):**
  - Calls `session-status` to sync plan immediately (no waiting for webhook)
  - Clears URL params and shows success toast
- **On cancel (`?canceled=true`):** shows info toast
- **"Manage Billing" button:** only rendered if `stripeCustomerId` exists
- **Subscription badge:** color-coded by status
  - Green = active | Blue = trialing | Orange = past_due | Red = canceled
- Displays renewal date (`currentPeriodEnd`) and cancellation warning if `cancelAtPeriodEnd: true`
- Lower-tier plan buttons are disabled if already on a higher plan (downgrade must go through portal)

### `/pricing` — Public Pricing Page

- Full plan comparison table, feature list, FAQ accordion, bottom CTA
- If agent is logged in → clicking a plan goes to `/agent/billing`
- If not logged in → opens `AuthModal` (sign up / log in), carrying the selected plan in the URL
- Contains placeholder price disclaimer footnote

### `PricingSection` — Homepage Embed

- Simplified version of the pricing UI
- Links unauthenticated users to `/signup?plan=standard|pro`
- Links authenticated agents directly to `/agent/billing`

---

## Current Status

### What Is Fully Implemented

| Feature | Status |
|---|---|
| Stripe singleton with lazy init (build-safe) | Done |
| Hosted Checkout flow (subscription mode) | Done |
| Stripe Customer lazy creation | Done |
| Customer Portal integration | Done |
| Webhook with HMAC signature verification | Done |
| Webhook idempotency (StripeEvent collection + TTL) | Done |
| All 6 webhook event types handled | Done |
| `cancel_at_period_end` tracking and UI display | Done |
| Session-status instant sync on redirect-back | Done |
| Plan limit enforcement (server-side) | Done |
| Admin health-check endpoint | Done |
| Post-signup auto-checkout flow | Done |
| Subscription fields on User document with indexes | Done |
| Public pricing page + homepage pricing section | Done |

### What Is Incomplete or Not Yet Done

| Gap | Details |
|---|---|
| Real Stripe price IDs not configured | Placeholder IDs in `.env.local`; must create actual recurring prices in Stripe Dashboard and paste IDs |
| Prices not confirmed | UI shows S$49 / S$99 with a disclaimer — must confirm with Angel before launch |
| No production webhook endpoint registered | Stripe Dashboard → Developers → Webhooks → no production endpoint added yet |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` unused | Declared in `.env.example` but no Stripe.js Elements exist; effectively dead config |
| No downgrade UI | Agents can only upgrade in the billing UI; downgrade requires Stripe Customer Portal |
| No automated tests | Zero test coverage for checkout, webhook, session-status, or plan enforcement |
| `NEXT_PUBLIC_APP_URL` must be set in production | Defaults to `localhost:8080`; will break success/cancel redirect URLs if missing |
| No email notifications | No emails sent on payment success, failure, or plan change (Stripe can handle this via Dashboard email settings) |
| No Stripe CLI local webhook forwarding configured | Development requires `stripe listen --forward-to localhost:8080/api/webhooks/stripe` — not in any dev script |

---

## What's Left — End-to-End Checklist

To bring the Stripe integration to a fully working, production-ready state, complete the following in order:

### Step 1 — Stripe Dashboard Setup

- [ ] Create a Stripe account (or confirm access to the existing one)
- [ ] Create a **Standard** recurring price (S$49/month or confirmed amount) → copy the `price_…` ID
- [ ] Create a **Pro** recurring price (S$99/month or confirmed amount) → copy the `price_…` ID
- [ ] Enable the **Customer Portal** in Stripe Dashboard (Settings → Billing → Customer portal)
- [ ] Configure allowed portal actions (cancel, plan change, payment method update)

### Step 2 — Environment Configuration

- [ ] Set `STRIPE_SECRET_KEY` to the live secret key (`sk_live_…`)
- [ ] Set `STRIPE_STANDARD_PRICE_ID` to the Standard plan price ID from Step 1
- [ ] Set `STRIPE_PRO_PRICE_ID` to the Pro plan price ID from Step 1
- [ ] Set `STRIPE_WEBHOOK_SECRET` (obtained after Step 3)
- [ ] Set `NEXT_PUBLIC_APP_URL` to the production domain (e.g., `https://angel.com.sg`)
- [ ] Update UI prices (`S$49` / `S$99`) in the pricing page and pricing section to match confirmed amounts
- [ ] Remove the placeholder disclaimer footnote from `/pricing/page.tsx`

### Step 3 — Webhook Registration

- [ ] In Stripe Dashboard → Developers → Webhooks → Add endpoint
  - URL: `https://yourdomain.com/api/webhooks/stripe`
  - Events to listen for:
    - `checkout.session.completed`
    - `customer.subscription.created`
    - `customer.subscription.updated`
    - `customer.subscription.deleted`
    - `invoice.payment_succeeded`
    - `invoice.payment_failed`
- [ ] Copy the webhook signing secret (`whsec_…`) → set as `STRIPE_WEBHOOK_SECRET`

### Step 4 — Local Development Setup

- [ ] Install Stripe CLI: `brew install stripe/stripe-cli/stripe`
- [ ] Authenticate: `stripe login`
- [ ] Forward webhooks locally during development:
  ```bash
  stripe listen --forward-to localhost:8080/api/webhooks/stripe
  ```
- [ ] Use the local signing secret printed by the CLI as `STRIPE_WEBHOOK_SECRET` in `.env.local`
- [ ] Add `"stripe:listen"` as a dev script in `package.json` (optional, for convenience)

### Step 5 — Verification

- [ ] Hit `/api/admin/stripe/health` — confirm all checks pass
- [ ] Run a test checkout with a Stripe test card (`4242 4242 4242 4242`)
- [ ] Confirm plan updates in DB after redirect-back (session-status path)
- [ ] Confirm plan updates via webhook (check Stripe Dashboard webhook logs)
- [ ] Test plan limit: create 3 listings on Starter → 4th should return `403 upgradeRequired`
- [ ] Test Customer Portal: cancel subscription → confirm plan reverts to Starter in the app
- [ ] Test `invoice.payment_failed` by using Stripe's test card `4000 0000 0000 0341`

### Step 6 — Optional Improvements

- [ ] **Downgrade UI** — allow agents to switch from Pro → Standard in the billing page (currently must go through portal)
- [ ] **Email notifications** — configure Stripe Dashboard to send payment confirmation and failure emails to customers
- [ ] **Automated tests** — add Jest/Vitest tests for:
  - Checkout session creation
  - Webhook event handling (mock Stripe events)
  - Plan limit enforcement
- [ ] **Remove unused `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`** — or implement a use case for it (e.g., Stripe.js for displaying saved payment method)
- [ ] **Trial period** — if desired, add `trial_period_days` to the checkout session for Standard/Pro
- [ ] **Proration handling** — confirm behavior when an agent upgrades mid-cycle (Stripe prorates by default)
- [ ] **Webhook retry monitoring** — periodically check Stripe Dashboard → Webhook logs for failed deliveries

---

## Quick Reference — Stripe API Calls Made

| Route | Stripe Call |
|---|---|
| `create-checkout` | `stripe.customers.create()` (if needed), `stripe.checkout.sessions.create()` |
| `create-portal` | `stripe.billingPortal.sessions.create()` |
| `session-status` | `stripe.checkout.sessions.retrieve()` with subscription expand |
| `webhooks/stripe` | `stripe.webhooks.constructEvent()` (verification only) |
| `admin/stripe/health` | `stripe.prices.retrieve()` × 2, key format validation |

---

*This document reflects the state of the Stripe integration as of May 9, 2026. Refer to [STRIPE_SETUP.md](./STRIPE_SETUP.md) for the original step-by-step setup guide.*
