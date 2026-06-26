# Stripe Setup — Step by Step

End-to-end Stripe checkout, customer portal, and subscription lifecycle is **already implemented**. You only need to plug in your test keys, create two products, and configure a webhook. Total time: about 10 minutes.

---

## 1. Get test keys

1. Go to https://dashboard.stripe.com/test/apikeys
2. Copy:
   - **Publishable key** (starts with `pk_test_`)
   - **Secret key** (starts with `sk_test_`)

---

## 2. Create the two paid products

Go to https://dashboard.stripe.com/test/products and create **two recurring monthly** products (one click each):

| Plan      | Suggested name | Suggested price | Billing  |
|-----------|----------------|-----------------|----------|
| Standard  | "Standard"     | SGD 49.00       | Monthly, recurring |
| Pro       | "Pro"          | SGD 99.00       | Monthly, recurring |

After saving each product, copy the **Price ID** that looks like `price_1AbCdEf...` (NOT the product id).

> The `Starter` plan is the free tier. **Do not** create a Stripe product for it — agents start on Starter automatically and never check out for it.

---

## 3. Set up the webhook

### Production / staging

1. Go to https://dashboard.stripe.com/test/webhooks → **Add endpoint**.
2. Endpoint URL: `https://YOUR_DOMAIN/api/webhooks/stripe`
3. Listen for these events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
4. Save and copy the **Signing secret** (starts with `whsec_`).

### Local development

You don't need a public URL — use the Stripe CLI:

```bash
brew install stripe/stripe-cli/stripe   # mac
stripe login
stripe listen --forward-to http://localhost:3000/api/webhooks/stripe
```

Use the same port your Next dev server listens on (e.g. `8080` if you use `next dev -p 8080`). The URL must end with `/api/webhooks/stripe` exactly — no typos.

```bash
# example if Next runs on 8080 instead:
stripe listen --forward-to http://localhost:8080/api/webhooks/stripe
```

The CLI prints a `whsec_...` signing secret. Use that for local `STRIPE_WEBHOOK_SECRET`.

---

## 4. Add the values to `.env.local`

Add these to `Property-portal/.env.local` (already templated in `.env.example`):

```env
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_STANDARD_PRICE_ID=price_...
STRIPE_PRO_PRICE_ID=price_...
```

Then restart the dev server.

---

## 5. Verify everything is wired up

While logged in as an admin, hit:

```
GET /api/admin/stripe/health
```

You should see something like:

```json
{
  "configured": {
    "secretKey": true,
    "publishableKey": true,
    "webhookSecret": true,
    "standardPriceId": true,
    "proPriceId": true
  },
  "mode": "test",
  "account": { "id": "acct_...", "ok": true },
  "prices": {
    "standard": { "ok": true, "active": true, "recurring": true, "currency": "sgd", "amount": 4900, "interval": "month" },
    "pro":      { "ok": true, "active": true, "recurring": true, "currency": "sgd", "amount": 9900, "interval": "month" }
  },
  "ready": true
}
```

`ready: true` means the integration is good to go.

---

## 6. End-to-end test flow

1. Sign up / log in as an **agent**.
2. Visit `/agent/billing`.
3. Click **Upgrade** on Standard or Pro.
4. You'll be redirected to Stripe Checkout. Use the official test card:
   - Card: `4242 4242 4242 4242`
   - Any future expiry, any CVC, any postal code.
5. Stripe redirects back to `/agent/billing?success=true&session_id=cs_test_...`
6. The page calls `/api/stripe/session-status` immediately to confirm the payment with Stripe (so you don't have to wait for the webhook).
7. Within a few seconds the webhook also fires — you'll see logs like `[stripe] checkout.session.completed → agent=… plan=standard` in the server console.
8. The agent's listing limit jumps from 3 (Starter) to 10 (Standard) or unlimited (Pro). Try creating a 4th listing — it now succeeds.

To test failure paths:
- Card `4000 0000 0000 0341` → succeeds at checkout, **fails on first renewal** (`invoice.payment_failed` → `subscriptionStatus = past_due`).
- Card `4000 0000 0000 9995` → declines at checkout.

---

## 7. Cancel / change plan flow

1. From `/agent/billing`, click **Manage Billing** (only visible once a Stripe customer exists).
2. The Stripe Customer Portal opens. From there, the agent can:
   - Cancel — flips `cancelAtPeriodEnd: true`. UI updates to "Ends on …".
   - Resume — flips it back.
   - Upgrade / downgrade — webhook re-syncs `plan` automatically.
   - Update payment method.

---

## 8. What's already implemented

| Area | Status |
|---|---|
| Hosted Stripe Checkout (`/api/stripe/create-checkout`) | ✅ |
| Customer Portal (`/api/stripe/create-portal`) | ✅ |
| Webhook with raw-body signature verification | ✅ |
| Idempotency (events deduped via `stripeEvents` collection, 30d TTL) | ✅ |
| Handlers for `checkout.session.completed`, `customer.subscription.created/updated/deleted`, `invoice.payment_succeeded`, `invoice.payment_failed` | ✅ |
| `cancel_at_period_end` tracked + reflected in UI | ✅ |
| Instant success-page sync via `/api/stripe/session-status` (no waiting on webhook) | ✅ |
| Admin diagnostic endpoint `/api/admin/stripe/health` | ✅ |
| Plan-limit enforcement on listing creation (Starter 3 / Standard 10 / Pro ∞) | ✅ |
| Pricing UI on homepage + agent billing page | ✅ |

---

## 9. Going live

1. Switch the dashboard to **Live mode**, repeat steps 1–4 with live keys / live products / live webhook URL.
2. Set `STRIPE_SECRET_KEY=sk_live_...`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...`.
3. Re-run `/api/admin/stripe/health` — `mode` should be `live`, `ready` should still be `true`.
4. Update prices in your live products if you change them — agents already on a sub continue paying their original price (Stripe behaviour); new sign-ups get the new price.
