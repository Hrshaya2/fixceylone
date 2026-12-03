import { metric } from "@vercel/functions";
import { DEFAULT_CONTENT } from "./_lib/default-content.js";
import { readSiteContent, writeSiteContent } from "./_lib/storage.js";
import { getAdminSession } from "./_lib/auth.js";

export async function GET() {
  const startedAt = performance.now();
  let outcome = "success";
  try {
    const content = await readSiteContent();
    return Response.json(content, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    outcome = "error";
    console.error("GET /api/content failed:", error);
    return Response.json(DEFAULT_CONTENT, { status: 200 });
  } finally {
    metric("cms.content.read", 1, { outcome });
    metric("cms.content.read_duration_ms", performance.now() - startedAt, { outcome });
  }
}

export async function PUT(request) {
  const startedAt = performance.now();
  let outcome = "success";
  try {
    const session = getAdminSession(request);
    if (!session) {
      outcome = "unauthorized";
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    if (!body || typeof body !== "object") {
      outcome = "bad_request";
      return Response.json({ error: "Invalid content payload" }, { status: 400 });
    }

    const saved = await writeSiteContent(body);
    return Response.json({ ok: true, content: saved });
  } catch (error) {
    outcome = "error";
    console.error("PUT /api/content failed:", error);
    return Response.json({ error: "Failed to save site content" }, { status: 500 });
  } finally {
    metric("cms.content.write", 1, { outcome });
    metric("cms.content.write_duration_ms", performance.now() - startedAt, { outcome });
  }
}

export async function POST(request) {
  const startedAt = performance.now();
  let outcome = "success";
  try {
    const session = getAdminSession(request);
    if (!session) {
      outcome = "unauthorized";
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    if (body.action === "reset") {
      const resetContent = await writeSiteContent(structuredClone(DEFAULT_CONTENT));
      return Response.json({ ok: true, content: resetContent });
    }

    outcome = "bad_request";
    return Response.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error) {
    outcome = "error";
    console.error("POST /api/content failed:", error);
    return Response.json({ error: "Failed to process content action" }, { status: 500 });
  } finally {
    metric("cms.content.action", 1, { outcome });
    metric("cms.content.action_duration_ms", performance.now() - startedAt, { outcome });
  }
}
