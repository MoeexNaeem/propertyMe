/**
 * Bunny.net integration
 * ---------------------
 * Replaces Cloudinary as the media backend for PropertyMe.sg.
 *
 * Three Bunny services are used:
 *  1. Bunny Storage (Edge Storage zone) — durable storage for the original
 *     uploaded file.
 *  2. Bunny CDN Pull Zone + Optimizer — serves the file globally and
 *     transforms images on the fly via query-string params
 *     (?width=&height=&quality=&format=). No separate "process" step is
 *     needed: the Optimizer transforms at request time and the CDN caches
 *     the result.
 *  3. Bunny Stream — dedicated video library. Handles storage, multi-resolution
 *     encoding (1080p/720p) and playback for property walkthrough videos.
 *
 * Cache-busting:
 * Every file is written under a name that is unique per-upload
 * (timestamp + random hex). Because the CDN/Optimizer cache key is the file
 * URL, a "replace" is never actually an overwrite of an existing URL — it's
 * a brand-new URL — so the stale-cache problem described in the Bunny
 * proposal doc never occurs for normal create/replace flows. We still issue
 * a purge + storage delete when a file is explicitly removed, for hygiene
 * and to avoid unbounded storage growth.
 */

import crypto from "crypto";

// ============ CONFIGURATION ============

const STORAGE_ZONE = process.env.BUNNY_STORAGE_ZONE_NAME ?? "";
const STORAGE_API_KEY = process.env.BUNNY_STORAGE_ACCESS_KEY ?? "";
// Region-specific storage endpoint, e.g. "sg.storage.bunnycdn.com" for Singapore.
// Defaults to the main (Falkenstein/DE) endpoint if not set.
const STORAGE_HOSTNAME = process.env.BUNNY_STORAGE_HOSTNAME ?? "storage.bunnycdn.com";

// Pull Zone hostname that fronts the storage zone, e.g. "propertyme.b-cdn.net"
// or a custom domain mapped to the pull zone (e.g. "cdn.propertyme.sg").
const CDN_HOSTNAME = process.env.BUNNY_CDN_HOSTNAME ?? "";

// Pull Zone API key, used only for cache purge on delete. Optional.
const PULL_ZONE_API_KEY = process.env.BUNNY_PULL_ZONE_API_KEY ?? "";

// Bunny Stream (video library)
const STREAM_LIBRARY_ID = process.env.BUNNY_STREAM_LIBRARY_ID ?? "";
const STREAM_API_KEY = process.env.BUNNY_STREAM_API_KEY ?? "";
const STREAM_CDN_HOSTNAME = process.env.BUNNY_STREAM_CDN_HOSTNAME ?? ""; // e.g. "vz-xxxxx.b-cdn.net"

function assertImageConfig(): void {
  if (!STORAGE_ZONE || !STORAGE_API_KEY || !CDN_HOSTNAME) {
    throw new Error(
      "Bunny Storage is not configured. Set BUNNY_STORAGE_ZONE_NAME, BUNNY_STORAGE_ACCESS_KEY and BUNNY_CDN_HOSTNAME."
    );
  }
}

function assertStreamConfig(): void {
  if (!STREAM_LIBRARY_ID || !STREAM_API_KEY) {
    throw new Error(
      "Bunny Stream is not configured. Set BUNNY_STREAM_LIBRARY_ID and BUNNY_STREAM_API_KEY."
    );
  }
}

// ============ CACHE-BUSTING FILENAMES ============

/**
 * Builds a globally-unique storage path/filename for an upload.
 * Format: <folder>/<unix-seconds>-<8 hex chars>.<ext>
 * e.g. "properties/1718031822-a1b2c3d4.jpg"
 *
 * Because the name is unique every time (time never repeats, and the random
 * suffix avoids collisions within the same second), the CDN/Optimizer will
 * always treat it as a brand-new object — there is no stale-cache scenario
 * to manage, by construction.
 */
export function buildUniqueFileName(originalName: string, folder: string): string {
  const ext = (originalName.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const uniquePart = `${Math.floor(Date.now() / 1000)}-${crypto.randomBytes(4).toString("hex")}`;
  return `${folder}/${uniquePart}.${ext}`;
}

// ============ STORAGE (IMAGES) ============

export interface BunnyUploadResult {
  /** Public delivery URL, served via the CDN Pull Zone + Optimizer. */
  url: string;
  /** Path within the storage zone — store this; needed to delete later. */
  storage_path: string;
}

/**
 * Uploads a file buffer to Bunny Storage and returns the CDN-delivery URL.
 * Use for images. For videos, use `uploadVideoToStream` instead.
 *
 * `folder` mirrors how the previous Cloudinary integration organized
 * uploads (e.g. "sglanded/properties", "sglanded/profiles") — pass it
 * straight through from the caller.
 */
export async function uploadToBunnyStorage(
  buffer: Buffer,
  originalName: string,
  folder: string
): Promise<BunnyUploadResult> {
  assertImageConfig();

  const storagePath = buildUniqueFileName(originalName, folder);

  const res = await fetch(
    `https://${STORAGE_HOSTNAME}/${STORAGE_ZONE}/${storagePath}`,
    {
      method: "PUT",
      headers: {
        AccessKey: STORAGE_API_KEY,
        "Content-Type": "application/octet-stream",
      },
      body: new Uint8Array(buffer),
    }
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Bunny Storage upload failed (${res.status}): ${text}`);
  }

  return {
    url: `https://${CDN_HOSTNAME}/${storagePath}`,
    storage_path: storagePath,
  };
}

/**
 * Deletes a file from Bunny Storage by its storage path
 * (the `storage_path` returned from `uploadToBunnyStorage`, also usable
 * as the `public_id`-style identifier stored on documents).
 * Also purges the CDN cache for that URL so it can never resurface.
 */
export async function deleteFromBunnyStorage(storagePath: string): Promise<void> {
  if (!storagePath) return;
  assertImageConfig();

  const res = await fetch(
    `https://${STORAGE_HOSTNAME}/${STORAGE_ZONE}/${storagePath}`,
    {
      method: "DELETE",
      headers: { AccessKey: STORAGE_API_KEY },
    }
  );

  // 404 just means it's already gone — not an error for our purposes.
  if (!res.ok && res.status !== 404) {
    const text = await res.text().catch(() => "");
    throw new Error(`Bunny Storage delete failed (${res.status}): ${text}`);
  }

  await purgeCdnUrl(`https://${CDN_HOSTNAME}/${storagePath}`);
}

/**
 * Extracts the storage path from a full Bunny CDN URL, e.g.
 * "https://propertyme.b-cdn.net/properties/123-abc.jpg" -> "properties/123-abc.jpg"
 * Returns null if the URL doesn't look like a Bunny CDN URL we issued.
 */
export function storagePathFromUrl(url: string): string | null {
  if (!url || !CDN_HOSTNAME) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== CDN_HOSTNAME) return null;
    return parsed.pathname.replace(/^\/+/, "");
  } catch {
    return null;
  }
}

/**
 * Purges a single URL from the Bunny CDN edge cache. Best-effort: failures
 * are logged, not thrown, since cache-busting filenames make this a
 * belt-and-suspenders cleanup rather than something the app depends on.
 * No-op if BUNNY_PULL_ZONE_API_KEY isn't set.
 */
async function purgeCdnUrl(url: string): Promise<void> {
  if (!PULL_ZONE_API_KEY) return;
  try {
    const res = await fetch(
      `https://api.bunny.net/purge?url=${encodeURIComponent(url)}`,
      {
        method: "POST",
        headers: { AccessKey: PULL_ZONE_API_KEY },
      }
    );
    if (!res.ok) {
      console.error(`Bunny CDN purge failed (${res.status}) for ${url}`);
    }
  } catch (err) {
    console.error("Bunny CDN purge error:", err);
  }
}

// ============ IMAGE OPTIMIZER URL HELPERS ============

export interface OptimizerOptions {
  width?: number;
  height?: number;
  quality?: number; // 1-100
  /** "fill" (crop to exact size) or "limit" (scale down, preserve aspect) */
  crop?: "fill" | "limit";
}

/**
 * Builds a Bunny Optimizer delivery URL from a base CDN URL by appending
 * query params. The Optimizer (enabled on the Pull Zone, $9.50/mo) transforms
 * the image on first request and the CDN caches the transformed result —
 * no separate eager-transform upload step is required like the old
 * Cloudinary `eager` array.
 */
export function optimizedUrl(baseUrl: string, opts: OptimizerOptions): string {
  const params = new URLSearchParams();
  if (opts.width) params.set("width", String(opts.width));
  if (opts.height) params.set("height", String(opts.height));
  params.set("quality", String(opts.quality ?? 85));
  if (opts.crop === "fill" && opts.width && opts.height) {
    params.set("aspect_ratio", `${opts.width}:${opts.height}`);
    params.set("crop", "1"); // smart crop to the aspect ratio above
  }
  params.set("format", "auto"); // Optimizer serves AVIF/WebP automatically when supported

  return `${baseUrl}?${params.toString()}`;
}

/** 600x375 thumbnail — used on listing cards. Mirrors the old Cloudinary eager preset. */
export const thumbnailUrl = (baseUrl: string): string =>
  optimizedUrl(baseUrl, { width: 600, height: 375, crop: "fill", quality: 85 });

/** 1200x750 — used on property detail pages. Mirrors the old Cloudinary eager preset. */
export const detailImageUrl = (baseUrl: string): string =>
  optimizedUrl(baseUrl, { width: 1200, height: 750, crop: "fill", quality: 85 });

/** 2400px-wide cap, preserving aspect ratio — mirrors the old Cloudinary upload-time cap. */
export const fullSizeUrl = (baseUrl: string): string =>
  optimizedUrl(baseUrl, { width: 2400, crop: "limit", quality: 85 });

// ============ BUNNY STREAM (VIDEOS) ============

export interface BunnyStreamUploadResult {
  /** Bunny Stream video GUID — store this; needed to delete later. */
  video_id: string;
  /** Direct MP4 playback URL via the Stream CDN hostname (capped at 720p; use hls_url for adaptive up to 1080p). */
  url: string;
  /** HLS playlist URL, adaptive up to 1080p — use this in a video player when possible. */
  hls_url: string;
  /** Auto-generated thumbnail URL. */
  thumbnail_url: string;
}

/**
 * Uploads a video to Bunny Stream. Bunny Stream handles storage, free
 * multi-resolution encoding (1080p/720p), thumbnailing and the web player —
 * no manual transcoding step needed on our side (replaces the old Cloudinary
 * `width: 1920, height: 1080, crop: "limit"` video cap).
 */
export async function uploadVideoToStream(
  buffer: Buffer,
  title: string
): Promise<BunnyStreamUploadResult> {
  assertStreamConfig();

  // Step 1: create the video object
  const createRes = await fetch(
    `https://video.bunnycdn.com/library/${STREAM_LIBRARY_ID}/videos`,
    {
      method: "POST",
      headers: {
        AccessKey: STREAM_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title }),
    }
  );

  if (!createRes.ok) {
    const text = await createRes.text().catch(() => "");
    throw new Error(`Bunny Stream create failed (${createRes.status}): ${text}`);
  }

  const created = (await createRes.json()) as { guid: string };
  const videoId = created.guid;

  // Step 2: upload the binary content for that video object
  const uploadRes = await fetch(
    `https://video.bunnycdn.com/library/${STREAM_LIBRARY_ID}/videos/${videoId}`,
    {
      method: "PUT",
      headers: {
        AccessKey: STREAM_API_KEY,
        "Content-Type": "application/octet-stream",
      },
      body: new Uint8Array(buffer),
    }
  );

  if (!uploadRes.ok) {
    const text = await uploadRes.text().catch(() => "");
    throw new Error(`Bunny Stream upload failed (${uploadRes.status}): ${text}`);
  }

  const cdnHost = STREAM_CDN_HOSTNAME || `vz-${STREAM_LIBRARY_ID}.b-cdn.net`;

  return {
    video_id: videoId,
    url: `https://${cdnHost}/${videoId}/play_720p.mp4`,
    hls_url: `https://${cdnHost}/${videoId}/playlist.m3u8`,
    thumbnail_url: `https://${cdnHost}/${videoId}/thumbnail.jpg`,
  };
}

/** Deletes a video from Bunny Stream by its GUID. */
export async function deleteVideoFromStream(videoId: string): Promise<void> {
  if (!videoId) return;
  assertStreamConfig();

  const res = await fetch(
    `https://video.bunnycdn.com/library/${STREAM_LIBRARY_ID}/videos/${videoId}`,
    {
      method: "DELETE",
      headers: { AccessKey: STREAM_API_KEY },
    }
  );

  if (!res.ok && res.status !== 404) {
    const text = await res.text().catch(() => "");
    throw new Error(`Bunny Stream delete failed (${res.status}): ${text}`);
  }
}

/**
 * Given any media URL previously returned by this module, figures out
 * whether it's a Stream video and extracts the GUID, or a Storage/CDN
 * image and extracts the storage path. Used by delete routes that only
 * have a URL on hand (e.g. `Property.images` entries, which are plain
 * URL strings).
 */
export function identifyMediaFromUrl(
  url: string
): { type: "stream"; videoId: string } | { type: "storage"; storagePath: string } | null {
  if (!url) return null;

  const streamHost = STREAM_CDN_HOSTNAME || (STREAM_LIBRARY_ID ? `vz-${STREAM_LIBRARY_ID}.b-cdn.net` : "");
  if (streamHost && url.includes(streamHost)) {
    const match = url.match(/\/([0-9a-f-]{36})\//i);
    if (match) return { type: "stream", videoId: match[1] };
    return null;
  }

  const storagePath = storagePathFromUrl(url);
  if (storagePath) return { type: "storage", storagePath };

  return null;
}
