/**
 * Public site base URL for emails, share links, and Stripe redirects.
 * Set NEXT_PUBLIC_APP_URL in production (e.g. Cloud Run service URL).
 */
export function getAppBaseUrl(): string {
  const base =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_BASE_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim() ||
    "http://localhost:8080";
  return base.endsWith("/") ? base.slice(0, -1) : base;
}
