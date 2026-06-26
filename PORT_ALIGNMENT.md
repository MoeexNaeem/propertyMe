# Port Alignment (Single Source of Truth)

This project is standardized on **port `8080`** for all local run modes.

## Local URL

- App URL: `http://localhost:8080`
- `NEXT_PUBLIC_APP_URL` should be `http://localhost:8080`
- `NEXTAUTH_URL` should be `http://localhost:8080`

## NPM Commands and Port

- `npm run dev` -> `next dev -p 8080`
- `npm run dev:watch` -> `next dev -p 8080` (via `nodemon.json`)
- `npm start` -> `next start -p 8080` (via `nodemon.start.json`)
- `npm run start:prod` -> `next start -p 8080`

## Stripe Local Webhook

Use this when testing Stripe webhooks locally:

`stripe listen --forward-to http://localhost:8080/api/webhooks/stripe`

## Quick Rule

If you add/update any URL or callback in this project, default to:

`http://localhost:8080`
