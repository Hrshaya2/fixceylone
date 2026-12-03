import { metric } from "@vercel/functions";
import { getAdminSession } from "./_lib/auth.js";
import { uploadMedia } from "./_lib/storage.js";

const ALLOWED_MIME_PREFIX = "image/";
const MAX_BYTES = 4.2 * 1024 * 1024; // Within 4.5 MB Vercel Function request limit

export async function POST(request) {
  const startedAt = performance.now();
  let outcome = "success";
  try {
    const session = getAdminSession(request);
    if (!session) {
      outcome = "unauthorized";
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || typeof file.arrayBuffer !== "function") {
      outcome = "bad_request";
      return Response.json({ error: "No image file provided" }, { status: 400 });
    }

    const contentType = file.type || "image/jpeg";
    if (!contentType.startsWith(ALLOWED_MIME_PREFIX)) {
      outcome = "bad_request";
      return Response.json({ error: "Only image files are allowed" }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      outcome = "too_large";
      return Response.json(
        { error: "Image must be smaller than 4.2 MB" },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadMedia(buffer, file.name || "image.jpg", contentType);
    return Response.json({ ok: true, url: result.url, pathname: result.pathname });
  } catch (error) {
    outcome = "error";
    console.error("POST /api/upload failed:", error);
    return Response.json({ error: "Image upload failed" }, { status: 500 });
  } finally {
    metric("cms.media.upload", 1, { outcome });
    metric("cms.media.upload_duration_ms", performance.now() - startedAt, { outcome });
  }
}
