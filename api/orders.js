import crypto from "node:crypto";
import { metric } from "@vercel/functions";
import { getAdminSession } from "./_lib/auth.js";
import { readOrders, writeOrders } from "./_lib/storage.js";

export async function GET(request) {
  try {
    const session = getAdminSession(request);
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const orders = await readOrders();
    return Response.json({ orders });
  } catch (error) {
    console.error("GET /api/orders failed:", error);
    return Response.json({ error: "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(request) {
  const startedAt = performance.now();
  let outcome = "success";
  try {
    const body = await request.json().catch(() => ({}));
    if (body._honey || body.honey) {
      return Response.json({ ok: true });
    }

    const name = String(body.name || "").trim().slice(0, 120);
    const email = String(body.email || "").trim().slice(0, 160);
    const phone = String(body.phone || "").trim().slice(0, 60);
    const services = Array.isArray(body.services)
      ? body.services.map((s) => String(s).trim()).filter(Boolean).join(", ")
      : String(body.services || "Not specified").trim().slice(0, 400);
    const message = String(body.message || "").trim().slice(0, 4000);

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
      outcome = "validation_error";
      return Response.json(
        { error: "Please enter your name, a valid email, and project details." },
        { status: 400 }
      );
    }

    const newOrder = {
      id: `ord_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      name,
      email,
      phone,
      services: services || "Not specified",
      message,
      status: "new",
      notes: "",
      createdAt: new Date().toISOString(),
    };

    const existing = await readOrders();
    const updated = [newOrder, ...existing].slice(0, 500);
    await writeOrders(updated);

    return Response.json({ ok: true, id: newOrder.id });
  } catch (error) {
    outcome = "error";
    console.error("POST /api/orders failed:", error);
    return Response.json({ error: "Failed to submit order" }, { status: 500 });
  } finally {
    metric("orders.submitted", 1, { outcome });
    metric("orders.submit_duration_ms", performance.now() - startedAt, { outcome });
  }
}

export async function PATCH(request) {
  const startedAt = performance.now();
  let outcome = "success";
  try {
    const session = getAdminSession(request);
    if (!session) {
      outcome = "unauthorized";
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const id = String(body.id || "");
    if (!id) {
      outcome = "bad_request";
      return Response.json({ error: "Missing order id" }, { status: 400 });
    }

    const orders = await readOrders();
    const idx = orders.findIndex((o) => o.id === id);
    if (idx === -1) {
      outcome = "not_found";
      return Response.json({ error: "Order not found" }, { status: 404 });
    }

    const allowedStatuses = ["new", "in_progress", "quoted", "completed", "archived"];
    if (body.status && allowedStatuses.includes(body.status)) {
      orders[idx].status = body.status;
    }
    if (typeof body.notes === "string") {
      orders[idx].notes = body.notes.slice(0, 2000);
    }
    orders[idx].updatedAt = new Date().toISOString();

    await writeOrders(orders);
    return Response.json({ ok: true, order: orders[idx] });
  } catch (error) {
    outcome = "error";
    console.error("PATCH /api/orders failed:", error);
    return Response.json({ error: "Failed to update order" }, { status: 500 });
  } finally {
    metric("orders.updated", 1, { outcome });
  }
}

export async function DELETE(request) {
  try {
    const session = getAdminSession(request);
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return Response.json({ error: "Missing order id" }, { status: 400 });
    }

    const orders = await readOrders();
    const filtered = orders.filter((o) => o.id !== id);
    await writeOrders(filtered);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/orders failed:", error);
    return Response.json({ error: "Failed to delete order" }, { status: 500 });
  }
}
