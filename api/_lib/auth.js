import crypto from "node:crypto";
import { readAdminAuth, writeAdminAuth } from "./storage.js";

const COOKIE_NAME = "fx_admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getSigningSecret() {
  return (
    process.env.ADMIN_SECRET ||
    process.env.BLOB_READ_WRITE_TOKEN ||
    "fixceylone-local-dev-secret-key-2026"
  );
}

export function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyPasswordHash(password, salt, expectedHash) {
  const computed = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHash, "hex");
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

function safeEqualString(a, b) {
  const bufA = Buffer.from(String(a ?? ""), "utf8");
  const bufB = Buffer.from(String(b ?? ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function verifyAdminCredentials(username, password) {
  const customAuth = await readAdminAuth();
  if (customAuth && customAuth.hash && customAuth.salt) {
    const userOk = safeEqualString(
      String(username || "").trim().toLowerCase(),
      String(customAuth.username || "admin").trim().toLowerCase()
    );
    const passOk = verifyPasswordHash(password, customAuth.salt, customAuth.hash);
    return userOk && passOk ? customAuth.username : null;
  }

  const expectedUser = (process.env.ADMIN_USERNAME || "admin").trim();
  const expectedPass = process.env.ADMIN_PASSWORD || "Fixceylone@2026";
  const userOk = safeEqualString(
    String(username || "").trim().toLowerCase(),
    expectedUser.toLowerCase()
  );
  const passOk = safeEqualString(String(password || ""), expectedPass);
  return userOk && passOk ? expectedUser : null;
}

export async function updateAdminCredentials(newUsername, newPassword) {
  const cleanUser = String(newUsername || "admin").trim() || "admin";
  const { salt, hash } = hashPassword(newPassword);
  await writeAdminAuth({
    username: cleanUser,
    salt,
    hash,
    updatedAt: new Date().toISOString(),
  });
  return cleanUser;
}

export function createSessionToken(username) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      exp: Date.now() + SESSION_TTL_MS,
    }),
    "utf8"
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");

  if (!safeEqualString(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return { username: decoded.sub || "admin", exp: decoded.exp };
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

export function getAdminSession(request) {
  const authHeader = request.headers.get("authorization") || "";
  if (authHeader.startsWith("Bearer ")) {
    const session = verifySessionToken(authHeader.slice(7).trim());
    if (session) return session;
  }
  const cookies = parseCookies(request.headers.get("cookie") || "");
  return verifySessionToken(cookies[COOKIE_NAME]);
}

export function buildSessionCookie(token, request) {
  const isSecure =
    Boolean(process.env.VERCEL) ||
    (request?.url || "").startsWith("https://");
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isSecure ? "; Secure" : ""}`;
}

export function buildLogoutCookie(request) {
  const isSecure =
    Boolean(process.env.VERCEL) ||
    (request?.url || "").startsWith("https://");
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isSecure ? "; Secure" : ""}`;
}
