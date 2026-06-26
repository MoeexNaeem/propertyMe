import { uploadToBunnyStorage, uploadVideoToStream } from "@/lib/bunny";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

// Hard server-side size limits (client-side compression is a first pass, not a guarantee)
const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB
const MAX_VIDEO_BYTES = 200 * 1024 * 1024; // 200 MB

const DEFAULT_FOLDER = "sglanded/properties";

export async function POST(req: Request): Promise<Response> {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const requestedFolder = formData.get("folder");

    if (!(file instanceof File)) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }

    const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);
    const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);

    if (!isImage && !isVideo) {
      return Response.json(
        { error: "Invalid file type. Allowed: JPEG, PNG, WebP, MP4, MOV, WebM" },
        { status: 400 }
      );
    }

    const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (file.size > maxBytes) {
      return Response.json(
        { error: `File too large. Max size: ${isVideo ? "200MB" : "20MB"}` },
        { status: 413 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (isVideo) {
      // Bunny Stream: storage + free 1080p/720p encoding + web player, all
      // handled by Bunny — replaces the old Cloudinary 1080p video cap.
      const result = await uploadVideoToStream(buffer, file.name);
      return Response.json({
        url: result.url,
        public_id: result.video_id,
        hls_url: result.hls_url,
        thumbnail_url: result.thumbnail_url,
      });
    }

    // The frontend may request a logical folder (e.g. "sglanded/profiles" for
    // agent avatars, "sglanded/properties" for listing photos — same naming
    // the old Cloudinary integration used). Sanitize to safe path segments.
    // This is purely organizational: every file inside any folder still gets
    // a unique name from buildUniqueFileName, so cache-busting is unaffected
    // either way.
    const folder =
      typeof requestedFolder === "string" && requestedFolder.trim()
        ? requestedFolder
            .split("/")
            .map((segment) => segment.replace(/[^a-zA-Z0-9_-]/g, ""))
            .filter(Boolean)
            .join("/") || DEFAULT_FOLDER
        : DEFAULT_FOLDER;

    // Images go to Bunny Storage; delivery + on-the-fly resizing/format
    // conversion (replacing Cloudinary's quality:auto:good / fetch_format:auto
    // / eager 600x375 + 1200x750 derivatives) is handled by the CDN Pull Zone
    // + Optimizer at request time via thumbnailUrl()/detailImageUrl() in
    // src/lib/bunny.ts — call those when rendering, instead of baking fixed
    // sizes in at upload time.
    const result = await uploadToBunnyStorage(buffer, file.name, folder);

    return Response.json({
      url: result.url,
      public_id: result.storage_path,
    });
  } catch (err: unknown) {
    console.error("Upload error:", err);
    return Response.json({ error: "Upload failed" }, { status: 500 });
  }
}
