/**
 * Shared helpers for telling images and videos apart inside a Property's
 * `images` array (which actually stores mixed image + video URLs).
 *
 * IMPORTANT: any component that renders `property.images[i]` as a thumbnail
 * (cards, admin tables, dashboards, modals) MUST use `isVideoUrl` before
 * passing the URL to `next/image`. Bunny Stream video URLs (.../play_720p.mp4)
 * are not valid inputs for the image optimizer — Bunny returns a 403 when
 * Next.js tries to fetch them as an image, and the thumbnail breaks.
 */

const VIDEO_EXTENSION_RE = /\.(mp4|webm|ogg|mov|m3u8)(\?.*)?$/i;

/** True if the URL points to a video (by file extension) rather than an image. */
export function isVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return VIDEO_EXTENSION_RE.test(url);
}

/**
 * Picks the first *image* URL from a Property.images array, skipping any
 * leading video entries. Falls back to `fallback` if there's no image at all
 * (e.g. the property only has videos, or no media yet).
 */
export function firstImageUrl(
  images: readonly string[] | null | undefined,
  fallback: string
): string {
  if (!images || images.length === 0) return fallback;
  const firstImage = images.find((url) => !!url && !isVideoUrl(url));
  return firstImage ?? fallback;
}
