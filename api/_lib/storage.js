import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { put, list, del } from "@vercel/blob";
import { DEFAULT_CONTENT } from "./default-content.js";

const LOCAL_DIR = path.join(process.cwd(), ".local-cms");

function hasBlobToken() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function getSecretKey() {
  const secret =
    process.env.ADMIN_SECRET ||
    process.env.BLOB_READ_WRITE_TOKEN ||
    "fixceylone-local-dev-secret-key-2026";
  return crypto.scryptSync(secret, "fixceylone-cms-v1", 32);
}

export function encryptJson(data) {
  const key = getSecretKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(data), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: 1,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  });
}

export function decryptJson(payloadStr) {
  const parsed = JSON.parse(payloadStr);
  const key = getSecretKey();
  const iv = Buffer.from(parsed.iv, "base64");
  const tag = Buffer.from(parsed.tag, "base64");
  const encrypted = Buffer.from(parsed.data, "base64");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return JSON.parse(decrypted.toString("utf8"));
}

function mergeWithDefaults(saved) {
  if (!saved || typeof saved !== "object") {
    return structuredClone(DEFAULT_CONTENT);
  }
  const base = structuredClone(DEFAULT_CONTENT);
  for (const key of Object.keys(base)) {
    if (saved[key] !== undefined) {
      if (Array.isArray(base[key])) {
        base[key] = Array.isArray(saved[key]) ? saved[key] : base[key];
      } else if (base[key] && typeof base[key] === "object") {
        base[key] = { ...base[key], ...saved[key] };
      } else {
        base[key] = saved[key];
      }
    }
  }
  if (saved.about?.founder) {
    base.about.founder = {
      ...DEFAULT_CONTENT.about.founder,
      ...saved.about.founder,
      socials: {
        ...DEFAULT_CONTENT.about.founder.socials,
        ...(saved.about.founder.socials || {}),
      },
    };
  }
  if (saved.about?.cta) {
    base.about.cta = { ...DEFAULT_CONTENT.about.cta, ...saved.about.cta };
  }
  if (saved.footer?.socials) {
    base.footer.socials = { ...DEFAULT_CONTENT.footer.socials, ...saved.footer.socials };
  }
  base._updatedAt = saved._updatedAt || null;
  return base;
}

async function readLatestBlobText(prefix) {
  const { blobs } = await list({ prefix });
  if (!blobs || blobs.length === 0) return null;
  const sorted = [...blobs].sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  );
  const res = await fetch(sorted[0].url, { cache: "no-store" });
  if (!res.ok) return null;
  return await res.text();
}

async function writeVersionedBlobText(prefix, ext, text, contentType = "text/plain") {
  const pathname = `${prefix}${Date.now()}.${ext}`;
  const created = await put(pathname, text, {
    access: "public",
    addRandomSuffix: true,
    contentType,
    cacheControlMaxAge: 60,
  });

  try {
    const { blobs } = await list({ prefix });
    const staleUrls = blobs.filter((b) => b.url !== created.url).map((b) => b.url);
    if (staleUrls.length > 0) {
      await del(staleUrls);
    }
  } catch (cleanupErr) {
    console.error("Non-fatal blob cleanup warning:", cleanupErr);
  }
  return created;
}

/* ---------- Site Content ---------- */
export async function readSiteContent() {
  if (hasBlobToken()) {
    try {
      const raw = await readLatestBlobText("cms/site-content-");
      if (!raw) return structuredClone(DEFAULT_CONTENT);
      return mergeWithDefaults(JSON.parse(raw));
    } catch (err) {
      console.error("Failed reading site content from Blob:", err);
      return structuredClone(DEFAULT_CONTENT);
    }
  }

  try {
    const raw = await fs.readFile(path.join(LOCAL_DIR, "site-content.json"), "utf8");
    return mergeWithDefaults(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_CONTENT);
  }
}

export async function writeSiteContent(content) {
  const payload = {
    ...mergeWithDefaults(content),
    _updatedAt: new Date().toISOString(),
  };
  const serialized = JSON.stringify(payload, null, 2);

  if (hasBlobToken()) {
    await writeVersionedBlobText("cms/site-content-", "json", serialized, "application/json");
    return payload;
  }

  await fs.mkdir(LOCAL_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_DIR, "site-content.json"), serialized, "utf8");
  return payload;
}

/* ---------- Encrypted Orders ---------- */
export async function readOrders() {
  if (hasBlobToken()) {
    try {
      const raw = await readLatestBlobText("cms/orders-");
      if (!raw) return [];
      const orders = decryptJson(raw);
      return Array.isArray(orders) ? orders : [];
    } catch (err) {
      console.error("Failed reading orders from Blob:", err);
      return [];
    }
  }

  try {
    const raw = await fs.readFile(path.join(LOCAL_DIR, "orders.json"), "utf8");
    const orders = JSON.parse(raw);
    return Array.isArray(orders) ? orders : [];
  } catch {
    return [];
  }
}

export async function writeOrders(orders) {
  const safeOrders = Array.isArray(orders) ? orders : [];
  if (hasBlobToken()) {
    const encrypted = encryptJson(safeOrders);
    await writeVersionedBlobText("cms/orders-", "enc", encrypted, "application/octet-stream");
    return safeOrders;
  }

  await fs.mkdir(LOCAL_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_DIR, "orders.json"), JSON.stringify(safeOrders, null, 2), "utf8");
  return safeOrders;
}

/* ---------- Encrypted Admin Credentials Override ---------- */
export async function readAdminAuth() {
  if (hasBlobToken()) {
    try {
      const raw = await readLatestBlobText("cms/admin-auth-");
      if (!raw) return null;
      return decryptJson(raw);
    } catch (err) {
      console.error("Failed reading admin auth from Blob:", err);
      return null;
    }
  }

  try {
    const raw = await fs.readFile(path.join(LOCAL_DIR, "admin-auth.json"), "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function writeAdminAuth(authRecord) {
  if (hasBlobToken()) {
    const encrypted = encryptJson(authRecord);
    await writeVersionedBlobText("cms/admin-auth-", "enc", encrypted, "application/octet-stream");
    return authRecord;
  }

  await fs.mkdir(LOCAL_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_DIR, "admin-auth.json"), JSON.stringify(authRecord, null, 2), "utf8");
  return authRecord;
}

/* ---------- Media Uploads ---------- */
export async function uploadMedia(fileBuffer, originalName, contentType) {
  const cleanName = String(originalName || "upload.jpg")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .slice(-80);

  if (hasBlobToken()) {
    const blob = await put(`uploads/${Date.now()}-${cleanName}`, fileBuffer, {
      access: "public",
      addRandomSuffix: true,
      contentType: contentType || "application/octet-stream",
    });
    return { url: blob.url, pathname: blob.pathname };
  }

  const uploadsDir = path.join(LOCAL_DIR, "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  const filename = `${Date.now()}-${cleanName}`;
  await fs.writeFile(path.join(uploadsDir, filename), fileBuffer);
  return {
    url: `data:${contentType || "image/jpeg"};base64,${Buffer.from(fileBuffer).toString("base64")}`,
    pathname: `local/${filename}`,
  };
}
