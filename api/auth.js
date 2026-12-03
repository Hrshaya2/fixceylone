import { metric } from "@vercel/functions";
import {
  getAdminSession,
  verifyAdminCredentials,
  updateAdminCredentials,
  createSessionToken,
  buildSessionCookie,
  buildLogoutCookie,
} from "./_lib/auth.js";

export async function GET(request) {
  try {
    const session = getAdminSession(request);
    if (!session) {
      return Response.json({ authenticated: false }, { status: 200 });
    }
    return Response.json({
      authenticated: true,
      username: session.username,
      exp: session.exp,
    });
  } catch (error) {
    console.error("GET /api/auth failed:", error);
    return Response.json({ authenticated: false }, { status: 500 });
  }
}

export async function POST(request) {
  const startedAt = performance.now();
  let outcome = "success";
  let action = "unknown";

  try {
    const body = await request.json().catch(() => ({}));
    action = String(body.action || "login");

    if (action === "login") {
      const verifiedUser = await verifyAdminCredentials(body.username, body.password);
      if (!verifiedUser) {
        outcome = "invalid_credentials";
        return Response.json(
          { error: "Invalid username or password." },
          { status: 401 }
        );
      }

      const token = createSessionToken(verifiedUser);
      return Response.json(
        { ok: true, username: verifiedUser, token },
        {
          headers: {
            "Set-Cookie": buildSessionCookie(token, request),
          },
        }
      );
    }

    if (action === "logout") {
      return Response.json(
        { ok: true },
        {
          headers: {
            "Set-Cookie": buildLogoutCookie(request),
          },
        }
      );
    }

    if (action === "changePassword") {
      const session = getAdminSession(request);
      if (!session) {
        outcome = "unauthorized";
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }

      const currentOk = await verifyAdminCredentials(
        session.username,
        body.currentPassword
      );
      if (!currentOk) {
        outcome = "invalid_credentials";
        return Response.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }

      const nextPass = String(body.newPassword || "");
      if (nextPass.length < 6) {
        outcome = "bad_request";
        return Response.json(
          { error: "New password must be at least 6 characters." },
          { status: 400 }
        );
      }

      const nextUser = await updateAdminCredentials(
        body.newUsername || session.username,
        nextPass
      );
      const token = createSessionToken(nextUser);
      return Response.json(
        { ok: true, username: nextUser, token },
        {
          headers: {
            "Set-Cookie": buildSessionCookie(token, request),
          },
        }
      );
    }

    outcome = "bad_request";
    return Response.json({ error: "Invalid auth action" }, { status: 400 });
  } catch (error) {
    outcome = "error";
    console.error("POST /api/auth failed:", error);
    return Response.json({ error: "Authentication error" }, { status: 500 });
  } finally {
    metric("cms.auth", 1, { action, outcome });
    metric("cms.auth.duration_ms", performance.now() - startedAt, { action, outcome });
  }
}
