/*
 * Fixceylone Studio — Admin Dashboard Controller
 */
(() => {
  const ICON_PRESETS = [
    { label: "Monitor / Web Design", path: "M4 5h16v11H4zM8 20h8M12 16v4" },
    { label: "Code / Development", path: "M8 8l-4 4 4 4M16 8l4 4-4 4M13 6l-2 12" },
    { label: "Search / SEO", path: "M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5" },
    { label: "Analytics / Social", path: "M7 10v4M12 7v10M17 4v16" },
    { label: "Storefront / Business", path: "M4 10l8-6 8 6v10H4zM9 20v-6h6v6" },
    { label: "Location / Maps", path: "M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12zM12 11a2 2 0 100-4 2 2 0 000 4z" },
    { label: "Travel / Binoculars", path: "M3 12a4 4 0 108 0 4 4 0 00-8 0zM13 12a4 4 0 108 0 4 4 0 00-8 0zM7 8l5-3 5 3" },
    { label: "POS / Register", path: "M4 5h16v9H4zM2 18h20M9 14v4M15 14v4M8 9h4M15 9h1" },
    { label: "Smartphone / App", path: "M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2zm5 16h.01" },
    { label: "Sparkle / AI", path: "M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" },
  ];

  const TAB_META = {
    overview: ["Overview", "Quick summary of your website content and client enquiries"],
    orders: ["Orders & Inbox", "View, manage and reply to project requests from visitors"],
    hero: ["Hero & Branding", "Customize SEO, brand colors, navigation bar and hero banner"],
    services: ["Services", "Add, edit, reorder and upload images for your services marquee"],
    work: ["Work / Portfolio", "Manage portfolio projects, filter tabs and animated stat counters"],
    about: ["About & Founder", "Update your story, value cards, process steps and founder profile"],
    contact: ["Contact & Footer", "Edit contact details, order form chips, notifications and footer"],
    settings: ["Settings & Backup", "Update admin login credentials, export backups or reset defaults"],
  };

  let state = {
    user: "admin",
    activeTab: "overview",
    content: null,
    savedSnapshot: "",
    orders: [],
    orderFilter: "all",
    orderSearch: "",
  };

  const $ = (id) => document.getElementById(id);
  const esc = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const normHex = (val, fallback = "#4f8bff") => {
    const s = String(val || "").trim();
    if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
    if (/^#[0-9a-fA-F]{8}$/.test(s)) return s.slice(0, 7);
    return fallback;
  };

  function toast(msg, type = "ok") {
    const stack = $("toast-stack");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      setTimeout(() => el.remove(), 220);
    }, 3400);
  }

  function setDirtyUI() {
    const current = state.content ? JSON.stringify(state.content) : "";
    const dirty = Boolean(state.content && current !== state.savedSnapshot);
    $("dirty-pill").hidden = !dirty;
    $("discard-btn").hidden = !dirty;
  }

  function markMutated() {
    setDirtyUI();
    updateSidebarBadges();
  }

  function updateSidebarBadges() {
    if (state.content) {
      $("nav-services-count").textContent = (state.content.services || []).length;
      $("nav-work-count").textContent = (state.content.projects || []).length;
    }
    const newCount = state.orders.filter((o) => o.status === "new").length;
    const badge = $("nav-orders-badge");
    badge.textContent = newCount;
    badge.hidden = newCount === 0;
  }

  async function apiFetch(url, opts = {}) {
    const token = sessionStorage.getItem("fx_token");
    const headers = { ...(opts.headers || {}) };
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(url, { ...opts, headers });
    if (res.status === 401 && url !== "/api/auth") {
      showLogin();
      throw new Error("Session expired. Please sign in again.");
    }
    return res;
  }

  async function uploadImageFile(file) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiFetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) {
      throw new Error(data.error || "Image upload failed");
    }
    return data.url;
  }

  /* ---------- Auth & Bootstrap ---------- */
  function showLogin() {
    $("app-shell").hidden = true;
    $("login-view").hidden = false;
  }

  async function enterDashboard(username) {
    state.user = username || "admin";
    $("sb-username").textContent = state.user;
    $("sb-avatar").textContent = state.user.charAt(0).toUpperCase();
    $("login-view").hidden = true;
    $("app-shell").hidden = false;

    await Promise.all([loadContent(), loadOrders()]);
    renderActiveTab();
  }

  async function loadContent() {
    const res = await apiFetch("/api/content");
    const data = await res.json();
    state.content = data;
    state.savedSnapshot = JSON.stringify(data);
    setDirtyUI();
    updateSidebarBadges();
  }

  async function loadOrders() {
    try {
      const res = await apiFetch("/api/orders");
      if (!res.ok) return;
      const data = await res.json();
      state.orders = Array.isArray(data.orders) ? data.orders : [];
      updateSidebarBadges();
    } catch {
      state.orders = [];
    }
  }

  async function saveAllContent() {
    if (!state.content) return;
    const btn = $("save-btn");
    const lbl = $("save-btn-label");
    btn.disabled = true;
    lbl.textContent = "Publishing…";
    try {
      const res = await apiFetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state.content),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to save");
      state.content = json.content || state.content;
      state.savedSnapshot = JSON.stringify(state.content);
      setDirtyUI();
      updateSidebarBadges();
      toast("Changes published live to Fixceylone! ✨", "ok");
      if (state.activeTab === "overview") renderActiveTab();
    } catch (err) {
      toast(err.message || "Error saving changes", "err");
    } finally {
      btn.disabled = false;
      lbl.textContent = "Save & Publish";
    }
  }

  /* ---------- Reusable Upload Widget ---------- */
  function createUploadZone(currentUrl, onUrlChange, label = "Image") {
    const wrap = document.createElement("div");
    wrap.className = "upload-zone";

    const render = (url) => {
      wrap.innerHTML = `
        <div class="upload-thumb">
          ${url ? `<img src="${esc(url)}" alt="Preview" />` : `<span>No image</span>`}
        </div>
        <div class="upload-controls">
          <input type="text" class="url-in" placeholder="Image URL or path (e.g. images/...)" value="${esc(url || "")}" />
          <div class="upload-btns">
            <label class="btn-sm" style="cursor:pointer">
              <input type="file" accept="image/*" hidden class="file-in" />
              Upload ${esc(label)}
            </label>
            ${url ? `<button type="button" class="btn-sm btn-danger clr-btn">Clear</button>` : ""}
          </div>
        </div>
      `;

      const urlIn = wrap.querySelector(".url-in");
      const fileIn = wrap.querySelector(".file-in");
      const clrBtn = wrap.querySelector(".clr-btn");

      urlIn.addEventListener("input", () => {
        onUrlChange(urlIn.value.trim());
        const thumb = wrap.querySelector(".upload-thumb");
        thumb.innerHTML = urlIn.value.trim()
          ? `<img src="${esc(urlIn.value.trim())}" alt="Preview" />`
          : `<span>No image</span>`;
      });

      fileIn.addEventListener("change", async () => {
        const file = fileIn.files && fileIn.files[0];
        if (!file) return;
        const lblBtn = fileIn.parentElement;
        const origText = lblBtn.textContent.trim();
        lblBtn.textContent = "Uploading…";
        try {
          const uploadedUrl = await uploadImageFile(file);
          onUrlChange(uploadedUrl);
          render(uploadedUrl);
          toast("Image uploaded!", "ok");
        } catch (err) {
          toast(err.message || "Upload failed", "err");
          lblBtn.innerHTML = `<input type="file" accept="image/*" hidden class="file-in" /> ${esc(origText)}`;
        }
      });

      if (clrBtn) {
        clrBtn.addEventListener("click", () => {
          onUrlChange("");
          render("");
        });
      }
    };

    render(currentUrl);
    return wrap;
  }

  /* ---------- Modal Helper ---------- */
  let modalApplyHandler = null;
  function openEditorModal(title, buildBodyFn, onApply) {
    $("ed-title").textContent = title;
    const body = $("ed-body");
    body.innerHTML = "";
    buildBodyFn(body);
    modalApplyHandler = onApply;
    $("ed-modal").hidden = false;
  }
  function closeEditorModal() {
    $("ed-modal").hidden = true;
    modalApplyHandler = null;
  }

  $("ed-close").addEventListener("click", closeEditorModal);
  $("ed-cancel").addEventListener("click", closeEditorModal);
  $("ed-backdrop").addEventListener("click", closeEditorModal);
  $("ed-apply").addEventListener("click", () => {
    if (modalApplyHandler && modalApplyHandler() !== false) {
      closeEditorModal();
    }
  });

  /* ---------- Tab Switching ---------- */
  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll("#sb-nav .sb-link").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    const [title, sub] = TAB_META[tab] || ["Dashboard", ""];
    $("topbar-title").textContent = title;
    $("topbar-sub").textContent = sub;
    $("sidebar").classList.remove("open");
    $("sidebar-backdrop").classList.remove("open");
    renderActiveTab();
  }

  function renderActiveTab() {
    const container = $("panel-container");
    if (!state.content) {
      container.innerHTML = `<div class="empty-state">Loading studio content…</div>`;
      return;
    }
    container.innerHTML = "";
    switch (state.activeTab) {
      case "overview":
        renderOverview(container);
        break;
      case "orders":
        renderOrders(container);
        break;
      case "hero":
        renderHeroTab(container);
        break;
      case "services":
        renderServicesTab(container);
        break;
      case "work":
        renderWorkTab(container);
        break;
      case "about":
        renderAboutTab(container);
        break;
      case "contact":
        renderContactTab(container);
        break;
      case "settings":
        renderSettingsTab(container);
        break;
    }
  }

  /* ================= 1. OVERVIEW ================= */
  function renderOverview(root) {
    const svcCount = (state.content.services || []).length;
    const prjCount = (state.content.projects || []).length;
    const newOrders = state.orders.filter((o) => o.status === "new").length;
    const totalOrders = state.orders.length;
    const updatedStr = state.content._updatedAt
      ? new Date(state.content._updatedAt).toLocaleString()
      : "Default factory content";

    const kpi = document.createElement("div");
    kpi.className = "kpi-grid";
    kpi.innerHTML = `
      <div class="kpi-card" style="--c1:#4f8bff;--c2:#3fe0ff">
        <span>Active Services</span>
        <strong>${svcCount}</strong>
        <small>Displayed in infinite marquee</small>
      </div>
      <div class="kpi-card" style="--c1:#a66bff;--c2:#ff6fb1">
        <span>Portfolio Projects</span>
        <strong>${prjCount}</strong>
        <small>Showcased in Selected Work</small>
      </div>
      <div class="kpi-card" style="--c1:#ff6fb1;--c2:#f59e0b">
        <span>New Enquiries</span>
        <strong>${newOrders}</strong>
        <small>Awaiting your response</small>
      </div>
      <div class="kpi-card" style="--c1:#22c55e;--c2:#3fe0ff">
        <span>Total Orders</span>
        <strong>${totalOrders}</strong>
        <small>Last saved: ${esc(updatedStr)}</small>
      </div>
    `;
    root.appendChild(kpi);

    const shortcuts = document.createElement("section");
    shortcuts.className = "card-box";
    shortcuts.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Quick Customize</h3>
          <p>Jump straight to any part of your Fixceylone website</p>
        </div>
      </div>
      <div class="quick-grid">
        <button type="button" class="quick-tile" data-goto="hero">
          <strong>✨ Hero &amp; Theme Colors</strong>
          <span>Headline, gradient colors, badge, navbar &amp; SEO</span>
        </button>
        <button type="button" class="quick-tile" data-goto="services">
          <strong>🛠️ Services Marquee</strong>
          <span>Add/edit services, upload photos, steps &amp; pricing type</span>
        </button>
        <button type="button" class="quick-tile" data-goto="work">
          <strong>🚀 Portfolio &amp; Stats</strong>
          <span>Add client websites, screenshots, results &amp; counters</span>
        </button>
        <button type="button" class="quick-tile" data-goto="about">
          <strong>👤 About &amp; Founder</strong>
          <span>Edit story, Why Us cards, founder photo &amp; social links</span>
        </button>
        <button type="button" class="quick-tile" data-goto="contact">
          <strong>📞 Contact &amp; Footer</strong>
          <span>Phone, WhatsApp, email, service chips &amp; footer links</span>
        </button>
      </div>
    `;
    shortcuts.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.goto));
    });
    root.appendChild(shortcuts);

    const recentBox = document.createElement("section");
    recentBox.className = "card-box";
    const recent = state.orders.slice(0, 4);
    recentBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Recent Client Enquiries</h3>
          <p>Latest messages submitted through the website order form</p>
        </div>
        <button type="button" class="btn-outline" id="goto-orders-btn">Open Full Inbox →</button>
      </div>
      ${
        recent.length === 0
          ? `<div class="empty-state">No enquiries yet. When a visitor submits the Contact form, it will appear right here!</div>`
          : `<div class="orders-list">${recent
              .map(
                (o) => `
              <div class="order-card ${o.status === "new" ? "is-new" : ""}">
                <div class="order-top">
                  <div class="order-who">
                    <h4>${esc(o.name)} <span class="status-badge st-${esc(o.status)}">${esc(o.status.replace("_", " "))}</span></h4>
                    <div class="order-meta">
                      <span>📧 ${esc(o.email)}</span>
                      ${o.phone ? `<span>📱 ${esc(o.phone)}</span>` : ""}
                      <span>🕒 ${new Date(o.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                <div class="order-msg">${esc(o.message)}</div>
              </div>`
              )
              .join("")}</div>`
      }
    `;
    recentBox.querySelector("#goto-orders-btn").addEventListener("click", () => switchTab("orders"));
    root.appendChild(recentBox);
  }

  /* ================= 2. ORDERS & INBOX ================= */
  function toWhatsAppLink(phone, name) {
    let digits = String(phone || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("0") && digits.length === 10) {
      digits = "94" + digits.slice(1);
    }
    const text = encodeURIComponent(`Hi ${name || ""}, thanks for reaching out to Fixceylone! Regarding your project enquiry:`);
    return `https://wa.me/${digits}?text=${text}`;
  }

  function renderOrders(root) {
    const box = document.createElement("section");
    box.className = "card-box";

    const statuses = [
      ["all", "All"],
      ["new", "New"],
      ["in_progress", "In Progress"],
      ["quoted", "Quoted"],
      ["completed", "Completed"],
      ["archived", "Archived"],
    ];

    const filtered = state.orders.filter((o) => {
      if (state.orderFilter !== "all" && o.status !== state.orderFilter) return false;
      if (state.orderSearch) {
        const q = state.orderSearch.toLowerCase();
        const hay = `${o.name} ${o.email} ${o.phone} ${o.services} ${o.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    box.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Client Orders &amp; Enquiries (${filtered.length})</h3>
          <p>Encrypted &amp; stored securely. Reply directly via WhatsApp or Email.</p>
        </div>
        <button type="button" class="btn-outline" id="refresh-orders">↻ Refresh</button>
      </div>

      <div class="filter-bar">
        <div class="pill-tabs">
          ${statuses
            .map(
              ([id, lbl]) =>
                `<button type="button" class="pill-tab ${state.orderFilter === id ? "active" : ""}" data-st="${id}">${lbl}</button>`
            )
            .join("")}
        </div>
        <div class="f-field" style="min-width:240px">
          <input type="text" id="order-search" placeholder="Search client, phone, service…" value="${esc(state.orderSearch)}" />
        </div>
      </div>

      <div class="orders-list" id="orders-list-wrap">
        ${
          filtered.length === 0
            ? `<div class="empty-state">No matching enquiries found.</div>`
            : filtered
                .map((o) => {
                  const waUrl = toWhatsAppLink(o.phone, o.name);
                  const svcPills = String(o.services || "")
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  return `
                  <article class="order-card ${o.status === "new" ? "is-new" : ""}" data-oid="${esc(o.id)}">
                    <div class="order-top">
                      <div class="order-who">
                        <h4>${esc(o.name)} <span class="status-badge st-${esc(o.status)}">${esc(o.status.replace("_", " "))}</span></h4>
                        <div class="order-meta">
                          <span>📧 <a href="mailto:${esc(o.email)}">${esc(o.email)}</a></span>
                          ${o.phone ? `<span>📱 <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a></span>` : ""}
                          <span>🕒 ${new Date(o.createdAt).toLocaleString()}</span>
                        </div>
                      </div>
                      <div class="f-field" style="min-width:155px">
                        <select class="ord-status-sel">
                          <option value="new" ${o.status === "new" ? "selected" : ""}>New</option>
                          <option value="in_progress" ${o.status === "in_progress" ? "selected" : ""}>In Progress</option>
                          <option value="quoted" ${o.status === "quoted" ? "selected" : ""}>Quoted</option>
                          <option value="completed" ${o.status === "completed" ? "selected" : ""}>Completed</option>
                          <option value="archived" ${o.status === "archived" ? "selected" : ""}>Archived</option>
                        </select>
                      </div>
                    </div>

                    <div class="order-services">
                      ${svcPills.map((s) => `<span>${esc(s)}</span>`).join("")}
                    </div>

                    <div class="order-msg">${esc(o.message)}</div>

                    <div class="f-field">
                      <span>Private Notes</span>
                      <div style="display:flex;gap:8px">
                        <input type="text" class="ord-notes-in" placeholder="Add quote amount, follow-up date or notes…" value="${esc(o.notes || "")}" />
                        <button type="button" class="btn-sm ord-save-note">Save Note</button>
                      </div>
                    </div>

                    <div class="order-foot">
                      <div class="order-actions">
                        ${waUrl ? `<a href="${esc(waUrl)}" target="_blank" rel="noopener" class="btn-sm" style="border-color:rgba(34,197,94,.4);color:#86efac">💬 Reply on WhatsApp</a>` : ""}
                        <a href="mailto:${esc(o.email)}?subject=${encodeURIComponent("Regarding your Fixceylone project enquiry")}" class="btn-sm">✉️ Reply via Email</a>
                      </div>
                      <button type="button" class="btn-sm btn-danger ord-del-btn">Delete</button>
                    </div>
                  </article>`;
                })
                .join("")
        }
      </div>
    `;

    box.querySelector("#refresh-orders").addEventListener("click", async () => {
      await loadOrders();
      renderActiveTab();
      toast("Orders refreshed", "ok");
    });

    box.querySelectorAll(".pill-tab").forEach((b) => {
      b.addEventListener("click", () => {
        state.orderFilter = b.dataset.st;
        renderActiveTab();
      });
    });

    const searchIn = box.querySelector("#order-search");
    searchIn.addEventListener("input", () => {
      state.orderSearch = searchIn.value;
      const pos = searchIn.selectionStart;
      renderActiveTab();
      const nextIn = $("order-search");
      if (nextIn) {
        nextIn.focus();
        nextIn.setSelectionRange(pos, pos);
      }
    });

    box.querySelectorAll(".order-card").forEach((card) => {
      const id = card.dataset.oid;
      const sel = card.querySelector(".ord-status-sel");
      const noteIn = card.querySelector(".ord-notes-in");
      const saveNoteBtn = card.querySelector(".ord-save-note");
      const delBtn = card.querySelector(".ord-del-btn");

      sel.addEventListener("change", async () => {
        const res = await apiFetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, status: sel.value }),
        });
        if (res.ok) {
          const ord = state.orders.find((x) => x.id === id);
          if (ord) ord.status = sel.value;
          updateSidebarBadges();
          renderActiveTab();
          toast("Order status updated", "ok");
        }
      });

      saveNoteBtn.addEventListener("click", async () => {
        const res = await apiFetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, notes: noteIn.value }),
        });
        if (res.ok) {
          const ord = state.orders.find((x) => x.id === id);
          if (ord) ord.notes = noteIn.value;
          toast("Note saved", "ok");
        }
      });

      delBtn.addEventListener("click", async () => {
        if (!confirm("Delete this enquiry permanently?")) return;
        const res = await apiFetch(`/api/orders?id=${encodeURIComponent(id)}`, { method: "DELETE" });
        if (res.ok) {
          state.orders = state.orders.filter((x) => x.id !== id);
          updateSidebarBadges();
          renderActiveTab();
          toast("Enquiry deleted", "ok");
        }
      });
    });

    root.appendChild(box);
  }

  /* ================= 3. HERO & BRANDING ================= */
  function renderHeroTab(root) {
    const { seo, brand, theme, nav, hero } = state.content;

    // Hero Section Card
    const heroBox = document.createElement("section");
    heroBox.className = "card-box";
    heroBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Hero Banner Content</h3>
          <p>The first impression visitors see at the top of your website</p>
        </div>
      </div>
      <div class="form-grid">
        <label class="f-field">
          <span>Top Announcement Badge Text</span>
          <input type="text" id="h-badge" value="${esc(hero.badgeText)}" />
        </label>
        <label class="f-field">
          <span>Badge Link (e.g. #services)</span>
          <input type="text" id="h-badge-href" value="${esc(hero.badgeHref)}" />
        </label>
        <label class="f-field">
          <span>Headline — First Line</span>
          <input type="text" id="h-t1" value="${esc(hero.titleLine1)}" />
        </label>
        <label class="f-field">
          <span>Headline — Gradient Highlight</span>
          <input type="text" id="h-tg" value="${esc(hero.titleGradient)}" />
        </label>
        <label class="f-field span-2">
          <span>Hero Subtitle (each new line creates a line break)</span>
          <textarea id="h-sub" rows="3">${esc(hero.subtitle)}</textarea>
        </label>
        <label class="f-field">
          <span>Primary Button Text</span>
          <input type="text" id="h-p-txt" value="${esc(hero.primaryCtaText)}" />
        </label>
        <label class="f-field">
          <span>Primary Button Link</span>
          <input type="text" id="h-p-href" value="${esc(hero.primaryCtaHref)}" />
        </label>
        <label class="f-field">
          <span>Secondary Button Text</span>
          <input type="text" id="h-s-txt" value="${esc(hero.secondaryCtaText)}" />
        </label>
        <label class="f-field">
          <span>Secondary Button Link</span>
          <input type="text" id="h-s-href" value="${esc(hero.secondaryCtaHref)}" />
        </label>
        <label class="toggle-row">
          <input type="checkbox" id="h-s-show" ${hero.showSecondaryCta !== false ? "checked" : ""} />
          <span>Show Secondary ("Watch Demo") Button</span>
        </label>
        <label class="f-field">
          <span>Bottom Scroll Indicator Label</span>
          <input type="text" id="h-scroll" value="${esc(hero.scrollText)}" />
        </label>
      </div>
    `;
    const bindHero = (id, key, isCheck = false) => {
      const el = heroBox.querySelector(`#${id}`);
      el.addEventListener(isCheck ? "change" : "input", () => {
        hero[key] = isCheck ? el.checked : el.value;
        markMutated();
      });
    };
    bindHero("h-badge", "badgeText");
    bindHero("h-badge-href", "badgeHref");
    bindHero("h-t1", "titleLine1");
    bindHero("h-tg", "titleGradient");
    bindHero("h-sub", "subtitle");
    bindHero("h-p-txt", "primaryCtaText");
    bindHero("h-p-href", "primaryCtaHref");
    bindHero("h-s-txt", "secondaryCtaText");
    bindHero("h-s-href", "secondaryCtaHref");
    bindHero("h-s-show", "showSecondaryCta", true);
    bindHero("h-scroll", "scrollText");
    root.appendChild(heroBox);

    // Theme Colors Card
    const themeBox = document.createElement("section");
    themeBox.className = "card-box";
    const colorKeys = [
      ["bg", "Background"],
      ["text", "Main Text"],
      ["muted", "Muted Text"],
      ["blue", "Accent Blue"],
      ["purple", "Accent Purple"],
      ["pink", "Accent Pink"],
      ["cyan", "Accent Cyan"],
    ];
    themeBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Theme &amp; Aurora Colors</h3>
          <p>Customize the site's dark palette and gradient accents</p>
        </div>
        <button type="button" class="btn-sm" id="reset-theme-btn">Reset Default Palette</button>
      </div>
      <div class="color-grid">
        ${colorKeys
          .map(
            ([k, lbl]) => `
          <div class="color-box" data-ckey="${k}">
            <input type="color" value="${normHex(theme[k])}" />
            <div>
              <label>${lbl}</label>
              <input type="text" value="${esc(theme[k])}" />
            </div>
          </div>`
          )
          .join("")}
      </div>
      <div class="grad-preview" id="grad-preview" style="--p-blue:${esc(theme.blue)};--p-purple:${esc(theme.purple)};--p-pink:${esc(theme.pink)};background:${esc(theme.bg)};color:${esc(theme.text)}">
        ${esc(hero.titleLine1)} <span>${esc(hero.titleGradient)}</span>
      </div>
    `;
    const updatePreview = () => {
      const gp = themeBox.querySelector("#grad-preview");
      gp.style.setProperty("--p-blue", theme.blue);
      gp.style.setProperty("--p-purple", theme.purple);
      gp.style.setProperty("--p-pink", theme.pink);
      gp.style.background = theme.bg;
      gp.style.color = theme.text;
    };
    themeBox.querySelectorAll(".color-box").forEach((boxEl) => {
      const k = boxEl.dataset.ckey;
      const picker = boxEl.querySelector('input[type="color"]');
      const txt = boxEl.querySelector('input[type="text"]');
      picker.addEventListener("input", () => {
        theme[k] = picker.value;
        txt.value = picker.value;
        updatePreview();
        markMutated();
      });
      txt.addEventListener("input", () => {
        theme[k] = txt.value.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(theme[k])) picker.value = theme[k];
        updatePreview();
        markMutated();
      });
    });
    themeBox.querySelector("#reset-theme-btn").addEventListener("click", () => {
      Object.assign(theme, {
        bg: "#05060b",
        text: "#f4f5fb",
        muted: "#a3a8bd",
        blue: "#4f8bff",
        purple: "#a66bff",
        pink: "#ff6fb1",
        cyan: "#3fe0ff",
      });
      markMutated();
      renderActiveTab();
    });
    root.appendChild(themeBox);

    // SEO & Brand + Navbar Card
    const brandBox = document.createElement("section");
    brandBox.className = "card-box";
    brandBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>SEO, Brand Identity &amp; Navbar</h3>
          <p>Browser tab title, Google search description, brand name and navigation links</p>
        </div>
      </div>
      <div class="form-grid">
        <label class="f-field">
          <span>Brand Name</span>
          <input type="text" id="b-name" value="${esc(brand.name)}" />
        </label>
        <label class="f-field">
          <span>Page Title (SEO)</span>
          <input type="text" id="s-title" value="${esc(seo.title)}" />
        </label>
        <label class="f-field span-2">
          <span>Meta Description (SEO)</span>
          <textarea id="s-desc" rows="2">${esc(seo.description)}</textarea>
        </label>
        <label class="f-field">
          <span>Navbar CTA Button Text</span>
          <input type="text" id="n-cta-txt" value="${esc(nav.ctaText)}" />
        </label>
        <label class="f-field">
          <span>Navbar CTA Link</span>
          <input type="text" id="n-cta-href" value="${esc(nav.ctaHref)}" />
        </label>
        <label class="f-field">
          <span>Mobile Drawer CTA Text</span>
          <input type="text" id="n-mcta-txt" value="${esc(nav.mobileCtaText)}" />
        </label>
        <label class="f-field">
          <span>Copyright Text</span>
          <input type="text" id="b-copy" value="${esc(brand.copyright)}" />
        </label>
      </div>
      <div style="margin-top:20px">
        <div class="card-head" style="margin-bottom:10px">
          <div><h3>Navbar Menu Links</h3></div>
          <button type="button" class="btn-sm" id="add-nav-link">+ Add Link</button>
        </div>
        <div class="rep-list" id="nav-links-list"></div>
      </div>
    `;
    brandBox.querySelector("#b-name").addEventListener("input", (e) => { brand.name = e.target.value; markMutated(); });
    brandBox.querySelector("#s-title").addEventListener("input", (e) => { seo.title = e.target.value; markMutated(); });
    brandBox.querySelector("#s-desc").addEventListener("input", (e) => { seo.description = e.target.value; markMutated(); });
    brandBox.querySelector("#n-cta-txt").addEventListener("input", (e) => { nav.ctaText = e.target.value; markMutated(); });
    brandBox.querySelector("#n-cta-href").addEventListener("input", (e) => { nav.ctaHref = e.target.value; markMutated(); });
    brandBox.querySelector("#n-mcta-txt").addEventListener("input", (e) => { nav.mobileCtaText = e.target.value; markMutated(); });
    brandBox.querySelector("#b-copy").addEventListener("input", (e) => { brand.copyright = e.target.value; markMutated(); });

    const renderNavRows = () => {
      const listEl = brandBox.querySelector("#nav-links-list");
      listEl.innerHTML = nav.links
        .map(
          (l, idx) => `
          <div class="rep-row" data-idx="${idx}">
            <div class="rep-row-fields cols-2">
              <div class="f-field"><input type="text" class="nl-lbl" placeholder="Label (e.g. Services)" value="${esc(l.label)}" /></div>
              <div class="f-field"><input type="text" class="nl-href" placeholder="Href (e.g. #services)" value="${esc(l.href)}" /></div>
            </div>
            <button type="button" class="btn-sm btn-danger nl-del">✕</button>
          </div>`
        )
        .join("");
      listEl.querySelectorAll(".rep-row").forEach((row) => {
        const idx = +row.dataset.idx;
        row.querySelector(".nl-lbl").addEventListener("input", (e) => { nav.links[idx].label = e.target.value; markMutated(); });
        row.querySelector(".nl-href").addEventListener("input", (e) => { nav.links[idx].href = e.target.value; markMutated(); });
        row.querySelector(".nl-del").addEventListener("click", () => {
          nav.links.splice(idx, 1);
          markMutated();
          renderNavRows();
        });
      });
    };
    renderNavRows();
    brandBox.querySelector("#add-nav-link").addEventListener("click", () => {
      nav.links.push({ label: "New Link", href: "#" });
      markMutated();
      renderNavRows();
    });
    root.appendChild(brandBox);
  }

  /* ================= 4. SERVICES ================= */
  function openServiceModal(svc, isNew, onSave) {
    const draft = structuredClone(svc);
    draft.colors = Array.isArray(draft.colors) && draft.colors.length >= 2 ? draft.colors : ["#4f8bff", "#a66bff"];
    draft.highlights = Array.isArray(draft.highlights) ? draft.highlights : [];
    draft.features = Array.isArray(draft.features) ? draft.features : [];
    draft.steps = Array.isArray(draft.steps) ? draft.steps : [];
    draft.meta = Array.isArray(draft.meta) ? draft.meta : [["Timeline", "1–2 weeks"], ["Type", "Custom"]];

    openEditorModal(isNew ? "Add New Service" : `Edit Service — ${draft.title}`, (body) => {
      body.innerHTML = `
        <div class="form-grid">
          <label class="f-field">
            <span>Service Title *</span>
            <input type="text" id="ms-title" value="${esc(draft.title)}" />
          </label>
          <label class="f-field">
            <span>Category Tag (e.g. Design, Marketing)</span>
            <input type="text" id="ms-tag" value="${esc(draft.tag)}" />
          </label>
          <div class="f-field">
            <span>Accent Gradient Colors</span>
            <div style="display:flex;gap:10px">
              <div class="color-box" style="flex:1">
                <input type="color" id="ms-c1" value="${normHex(draft.colors[0], "#4f8bff")}" />
                <div><label>Start</label><input type="text" id="ms-c1-t" value="${esc(normHex(draft.colors[0], "#4f8bff"))}" /></div>
              </div>
              <div class="color-box" style="flex:1">
                <input type="color" id="ms-c2" value="${normHex(draft.colors[1], "#a66bff")}" />
                <div><label>End</label><input type="text" id="ms-c2-t" value="${esc(normHex(draft.colors[1], "#a66bff"))}" /></div>
              </div>
            </div>
          </div>
          <div class="f-field">
            <span>Card Icon</span>
            <select id="ms-icon-preset">
              <option value="">— Choose icon preset —</option>
              ${ICON_PRESETS.map((ic) => `<option value="${esc(ic.path)}" ${ic.path === draft.icon ? "selected" : ""}>${esc(ic.label)}</option>`).join("")}
            </select>
            <input type="text" id="ms-icon" placeholder="SVG path d=..." value="${esc(draft.icon || "")}" style="margin-top:6px" />
          </div>
          <div class="f-field span-2" id="ms-img-slot">
            <span>Service Card Cover Image (leave empty for gradient icon card)</span>
          </div>
          <label class="f-field span-2">
            <span>Short Card Summary (shown on hover)</span>
            <textarea id="ms-short" rows="2">${esc(draft.short)}</textarea>
          </label>
          <label class="f-field span-2">
            <span>Hover Highlights (one per line, 3 recommended)</span>
            <textarea id="ms-high" rows="3">${esc(draft.highlights.join("\n"))}</textarea>
          </label>
          <label class="f-field span-2">
            <span>Popup Lead Description</span>
            <textarea id="ms-lead" rows="3">${esc(draft.lead)}</textarea>
          </label>
          <label class="f-field">
            <span>"What's Included" Features (one per line)</span>
            <textarea id="ms-feat" rows="6">${esc(draft.features.join("\n"))}</textarea>
          </label>
          <label class="f-field">
            <span>"How We Work" Steps (one per line)</span>
            <textarea id="ms-steps" rows="6">${esc(draft.steps.join("\n"))}</textarea>
          </label>
          <div class="f-field span-2">
            <span>Popup Footer Metadata (Label : Value, one per line — e.g. Timeline: 1–3 weeks)</span>
            <textarea id="ms-meta" rows="3">${esc(draft.meta.map(([k, v]) => `${k}: ${v}`).join("\n"))}</textarea>
          </div>
        </div>
      `;

      body.querySelector("#ms-img-slot").appendChild(
        createUploadZone(draft.image, (url) => { draft.image = url; }, "Service Photo")
      );

      const c1 = body.querySelector("#ms-c1"), c1t = body.querySelector("#ms-c1-t");
      const c2 = body.querySelector("#ms-c2"), c2t = body.querySelector("#ms-c2-t");
      c1.addEventListener("input", () => { c1t.value = c1.value; });
      c1t.addEventListener("input", () => { if (/^#[0-9a-fA-F]{6}$/.test(c1t.value)) c1.value = c1t.value; });
      c2.addEventListener("input", () => { c2t.value = c2.value; });
      c2t.addEventListener("input", () => { if (/^#[0-9a-fA-F]{6}$/.test(c2t.value)) c2.value = c2t.value; });

      const preset = body.querySelector("#ms-icon-preset");
      const iconIn = body.querySelector("#ms-icon");
      preset.addEventListener("change", () => {
        if (preset.value) iconIn.value = preset.value;
      });
    }, () => {
      const b = $("ed-body");
      const title = b.querySelector("#ms-title").value.trim();
      if (!title) {
        toast("Service title is required", "err");
        return false;
      }
      const splitLines = (sel) =>
        b.querySelector(sel).value.split("\n").map((s) => s.trim()).filter(Boolean);

      draft.title = title;
      draft.tag = b.querySelector("#ms-tag").value.trim() || "Service";
      draft.colors = [b.querySelector("#ms-c1-t").value.trim() || "#4f8bff", b.querySelector("#ms-c2-t").value.trim() || "#a66bff"];
      draft.icon = b.querySelector("#ms-icon").value.trim() || ICON_PRESETS[0].path;
      draft.short = b.querySelector("#ms-short").value.trim();
      draft.highlights = splitLines("#ms-high");
      draft.lead = b.querySelector("#ms-lead").value.trim();
      draft.features = splitLines("#ms-feat");
      draft.steps = splitLines("#ms-steps");
      draft.meta = splitLines("#ms-meta").map((line) => {
        const idx = line.indexOf(":");
        return idx === -1 ? [line, ""] : [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
      });
      onSave(draft);
      return true;
    });
  }

  function renderServicesTab(root) {
    const sec = state.content.servicesSection;
    const services = state.content.services;

    const headBox = document.createElement("section");
    headBox.className = "card-box";
    headBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Services Section Header</h3>
          <p>Heading and intro paragraph above the horizontal scrolling cards</p>
        </div>
      </div>
      <div class="form-grid">
        <label class="f-field">
          <span>Eyebrow Tag</span>
          <input type="text" id="ss-ey" value="${esc(sec.eyebrow)}" />
        </label>
        <label class="f-field">
          <span>Popup CTA Button Text</span>
          <input type="text" id="ss-mcta" value="${esc(sec.modalCtaText)}" />
        </label>
        <label class="f-field">
          <span>Heading — First Part</span>
          <input type="text" id="ss-tb" value="${esc(sec.titleBefore)}" />
        </label>
        <label class="f-field">
          <span>Heading — Gradient Highlight</span>
          <input type="text" id="ss-tg" value="${esc(sec.titleGradient)}" />
        </label>
        <label class="f-field span-2">
          <span>Section Description</span>
          <textarea id="ss-desc" rows="2">${esc(sec.description)}</textarea>
        </label>
      </div>
    `;
    headBox.querySelector("#ss-ey").addEventListener("input", (e) => { sec.eyebrow = e.target.value; markMutated(); });
    headBox.querySelector("#ss-mcta").addEventListener("input", (e) => { sec.modalCtaText = e.target.value; markMutated(); });
    headBox.querySelector("#ss-tb").addEventListener("input", (e) => { sec.titleBefore = e.target.value; markMutated(); });
    headBox.querySelector("#ss-tg").addEventListener("input", (e) => { sec.titleGradient = e.target.value; markMutated(); });
    headBox.querySelector("#ss-desc").addEventListener("input", (e) => { sec.description = e.target.value; markMutated(); });
    root.appendChild(headBox);

    const listBox = document.createElement("section");
    listBox.className = "card-box";
    listBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>All Services (${services.length})</h3>
          <p>Click Edit to customize details, features, steps &amp; cover image</p>
        </div>
        <button type="button" class="btn-grad" id="add-svc-btn">+ Add Service</button>
      </div>
      <div class="item-grid">
        ${services
          .map((s, i) => {
            const c1 = normHex(s.colors?.[0], "#4f8bff");
            const c2 = normHex(s.colors?.[1], "#a66bff");
            return `
            <article class="item-card" data-idx="${i}">
              <div class="item-media" style="--c1:${c1};--c2:${c2}">
                ${s.image ? `<img src="${esc(s.image)}" alt="${esc(s.title)}" />` : ""}
                <span class="item-pill">0${i + 1} · ${esc(s.tag)}</span>
              </div>
              <div class="item-body">
                <h4>${esc(s.title)}</h4>
                <p>${esc(s.short)}</p>
                <div class="item-actions">
                  <div class="item-order-btns">
                    <button type="button" class="btn-sm mv-up" ${i === 0 ? "disabled" : ""} title="Move left/up">↑</button>
                    <button type="button" class="btn-sm mv-dn" ${i === services.length - 1 ? "disabled" : ""} title="Move right/down">↓</button>
                  </div>
                  <div class="item-edit-btns">
                    <button type="button" class="btn-sm ed-btn">Edit</button>
                    <button type="button" class="btn-sm btn-danger del-btn">Delete</button>
                  </div>
                </div>
              </div>
            </article>`;
          })
          .join("")}
      </div>
    `;

    listBox.querySelector("#add-svc-btn").addEventListener("click", () => {
      openServiceModal(
        {
          id: `svc-${Date.now()}`,
          title: "",
          tag: "New Service",
          icon: ICON_PRESETS[0].path,
          colors: ["#4f8bff", "#a66bff"],
          image: "",
          short: "",
          highlights: ["Custom design", "Fast turnaround", "Dedicated support"],
          lead: "",
          features: ["Feature 1", "Feature 2", "Feature 3"],
          steps: ["Consultation", "Design & Build", "Launch"],
          meta: [["Timeline", "1–2 weeks"], ["Type", "Custom"]],
        },
        true,
        (created) => {
          services.push(created);
          markMutated();
          renderActiveTab();
        }
      );
    });

    listBox.querySelectorAll(".item-card").forEach((card) => {
      const i = +card.dataset.idx;
      card.querySelector(".mv-up").addEventListener("click", () => {
        if (i === 0) return;
        [services[i - 1], services[i]] = [services[i], services[i - 1]];
        markMutated();
        renderActiveTab();
      });
      card.querySelector(".mv-dn").addEventListener("click", () => {
        if (i >= services.length - 1) return;
        [services[i + 1], services[i]] = [services[i], services[i + 1]];
        markMutated();
        renderActiveTab();
      });
      card.querySelector(".ed-btn").addEventListener("click", () => {
        openServiceModal(services[i], false, (updated) => {
          services[i] = updated;
          markMutated();
          renderActiveTab();
        });
      });
      card.querySelector(".del-btn").addEventListener("click", () => {
        if (!confirm(`Delete "${services[i].title}"?`)) return;
        services.splice(i, 1);
        markMutated();
        renderActiveTab();
      });
    });

    root.appendChild(listBox);
  }

  /* ================= 5. WORK / PORTFOLIO ================= */
  function openProjectModal(prj, isNew, filtersList, onSave) {
    const draft = structuredClone(prj);
    draft.filters = Array.isArray(draft.filters) ? draft.filters : [];
    draft.did = Array.isArray(draft.did) ? draft.did : [];
    draft.results = Array.isArray(draft.results) ? draft.results : [];
    draft.tags = Array.isArray(draft.tags) ? draft.tags : [];

    const selectableFilters = (filtersList || []).filter((f) => f.id !== "all");

    openEditorModal(isNew ? "Add Portfolio Project" : `Edit Project — ${draft.title}`, (body) => {
      body.innerHTML = `
        <div class="form-grid">
          <label class="f-field">
            <span>Project Title *</span>
            <input type="text" id="mp-title" value="${esc(draft.title)}" />
          </label>
          <label class="f-field">
            <span>Client / Subtitle</span>
            <input type="text" id="mp-client" value="${esc(draft.client)}" />
          </label>
          <label class="f-field">
            <span>Category Display Label</span>
            <input type="text" id="mp-cat" value="${esc(draft.category)}" />
          </label>
          <label class="f-field">
            <span>Year</span>
            <input type="text" id="mp-year" value="${esc(draft.year)}" />
          </label>
          <label class="f-field">
            <span>Browser Bar URL (e.g. myclient.com)</span>
            <input type="text" id="mp-url" value="${esc(draft.url)}" />
          </label>
          <div class="f-field">
            <span>Card Accent Color</span>
            <div class="color-box">
              <input type="color" id="mp-acc" value="${normHex(draft.accent, "#4f8bff")}" />
              <div><label>Hex</label><input type="text" id="mp-acc-t" value="${esc(normHex(draft.accent, "#4f8bff"))}" /></div>
            </div>
          </div>
          <div class="f-field span-2">
            <span>Filter Categories</span>
            <div style="display:flex;gap:14px;flex-wrap:wrap;padding:6px 0">
              ${selectableFilters
                .map(
                  (f) => `
                <label class="toggle-row">
                  <input type="checkbox" class="mp-flt" value="${esc(f.id)}" ${draft.filters.includes(f.id) ? "checked" : ""} />
                  <span>${esc(f.label)} (${esc(f.id)})</span>
                </label>`
                )
                .join("")}
            </div>
          </div>
          <div class="f-field span-2" id="mp-img-slot">
            <span>Full-Page Website Screenshot (scrolls on hover!)</span>
          </div>
          <label class="f-field span-2">
            <span>Short Card Summary</span>
            <textarea id="mp-short" rows="2">${esc(draft.short)}</textarea>
          </label>
          <label class="f-field span-2">
            <span>Popup Full Case Study Description</span>
            <textarea id="mp-desc" rows="3">${esc(draft.desc)}</textarea>
          </label>
          <label class="f-field">
            <span>"What We Did" Deliverables (one per line)</span>
            <textarea id="mp-did" rows="5">${esc(draft.did.join("\n"))}</textarea>
          </label>
          <label class="f-field">
            <span>Results Metrics (Value : Label, one per line — e.g. +68%: Tour enquiries)</span>
            <textarea id="mp-res" rows="5">${esc(draft.results.map(([n, l]) => `${n}: ${l}`).join("\n"))}</textarea>
          </label>
          <label class="f-field span-2">
            <span>Service Tags (comma separated — e.g. Web Design, Development, SEO)</span>
            <input type="text" id="mp-tags" value="${esc(draft.tags.join(", "))}" />
          </label>
        </div>
      `;

      body.querySelector("#mp-img-slot").appendChild(
        createUploadZone(draft.image, (url) => { draft.image = url; }, "Screenshot")
      );

      const acc = body.querySelector("#mp-acc"), acct = body.querySelector("#mp-acc-t");
      acc.addEventListener("input", () => { acct.value = acc.value; });
      acct.addEventListener("input", () => { if (/^#[0-9a-fA-F]{6}$/.test(acct.value)) acc.value = acct.value; });
    }, () => {
      const b = $("ed-body");
      const title = b.querySelector("#mp-title").value.trim();
      if (!title) {
        toast("Project title is required", "err");
        return false;
      }
      const splitLines = (sel) =>
        b.querySelector(sel).value.split("\n").map((s) => s.trim()).filter(Boolean);

      draft.title = title;
      draft.client = b.querySelector("#mp-client").value.trim();
      draft.category = b.querySelector("#mp-cat").value.trim();
      draft.year = b.querySelector("#mp-year").value.trim();
      draft.url = b.querySelector("#mp-url").value.trim();
      draft.accent = b.querySelector("#mp-acc-t").value.trim() || "#4f8bff";
      draft.filters = [...b.querySelectorAll(".mp-flt:checked")].map((c) => c.value);
      draft.short = b.querySelector("#mp-short").value.trim();
      draft.desc = b.querySelector("#mp-desc").value.trim();
      draft.did = splitLines("#mp-did");
      draft.results = splitLines("#mp-res").map((line) => {
        const idx = line.indexOf(":");
        return idx === -1 ? [line, ""] : [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
      });
      draft.tags = b.querySelector("#mp-tags").value.split(",").map((s) => s.trim()).filter(Boolean);
      onSave(draft);
      return true;
    });
  }

  function renderWorkTab(root) {
    const ws = state.content.workSection;
    const projects = state.content.projects;

    const headBox = document.createElement("section");
    headBox.className = "card-box";
    headBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Portfolio Header, Filters &amp; Stats</h3>
          <p>Customize Selected Work headings, filter tabs and animated achievement counters</p>
        </div>
      </div>
      <div class="form-grid">
        <label class="f-field">
          <span>Eyebrow</span>
          <input type="text" id="ws-ey" value="${esc(ws.eyebrow)}" />
        </label>
        <label class="f-field">
          <span>Popup CTA Button Text</span>
          <input type="text" id="ws-mcta" value="${esc(ws.modalCtaText)}" />
        </label>
        <label class="f-field">
          <span>Heading — First Part</span>
          <input type="text" id="ws-tb" value="${esc(ws.titleBefore)}" />
        </label>
        <label class="f-field">
          <span>Heading — Gradient Highlight</span>
          <input type="text" id="ws-tg" value="${esc(ws.titleGradient)}" />
        </label>
        <label class="f-field span-2">
          <span>Section Description</span>
          <textarea id="ws-desc" rows="2">${esc(ws.description)}</textarea>
        </label>
        <label class="f-field">
          <span>Bottom CTA Prompt</span>
          <input type="text" id="ws-cp" value="${esc(ws.ctaPrompt)}" />
        </label>
        <label class="f-field">
          <span>Bottom CTA Button Text</span>
          <input type="text" id="ws-ct" value="${esc(ws.ctaText)}" />
        </label>
      </div>

      <div style="margin-top:22px">
        <div class="card-head" style="margin-bottom:10px">
          <div><h3>Animated Stats Counters</h3></div>
          <button type="button" class="btn-sm" id="add-stat-btn">+ Add Counter</button>
        </div>
        <div class="rep-list" id="stats-rep"></div>
      </div>

      <div style="margin-top:22px">
        <div class="card-head" style="margin-bottom:10px">
          <div><h3>Filter Tabs (keep "all" first)</h3></div>
          <button type="button" class="btn-sm" id="add-flt-btn">+ Add Filter</button>
        </div>
        <div class="rep-list" id="flt-rep"></div>
      </div>
    `;

    headBox.querySelector("#ws-ey").addEventListener("input", (e) => { ws.eyebrow = e.target.value; markMutated(); });
    headBox.querySelector("#ws-mcta").addEventListener("input", (e) => { ws.modalCtaText = e.target.value; markMutated(); });
    headBox.querySelector("#ws-tb").addEventListener("input", (e) => { ws.titleBefore = e.target.value; markMutated(); });
    headBox.querySelector("#ws-tg").addEventListener("input", (e) => { ws.titleGradient = e.target.value; markMutated(); });
    headBox.querySelector("#ws-desc").addEventListener("input", (e) => { ws.description = e.target.value; markMutated(); });
    headBox.querySelector("#ws-cp").addEventListener("input", (e) => { ws.ctaPrompt = e.target.value; markMutated(); });
    headBox.querySelector("#ws-ct").addEventListener("input", (e) => { ws.ctaText = e.target.value; markMutated(); });

    const renderStats = () => {
      const wrap = headBox.querySelector("#stats-rep");
      wrap.innerHTML = (ws.stats || [])
        .map(
          (s, idx) => `
          <div class="rep-row" data-idx="${idx}">
            <div class="rep-row-fields cols-3">
              <div class="f-field"><input type="number" class="st-cnt" placeholder="Count" value="${esc(s.count)}" /></div>
              <div class="f-field"><input type="text" class="st-suf" placeholder="Suffix (+ or %)" value="${esc(s.suffix)}" /></div>
              <div class="f-field"><input type="text" class="st-lbl" placeholder="Label" value="${esc(s.label)}" /></div>
            </div>
            <button type="button" class="btn-sm btn-danger st-del">✕</button>
          </div>`
        )
        .join("");
      wrap.querySelectorAll(".rep-row").forEach((r) => {
        const idx = +r.dataset.idx;
        r.querySelector(".st-cnt").addEventListener("input", (e) => { ws.stats[idx].count = Number(e.target.value) || 0; markMutated(); });
        r.querySelector(".st-suf").addEventListener("input", (e) => { ws.stats[idx].suffix = e.target.value; markMutated(); });
        r.querySelector(".st-lbl").addEventListener("input", (e) => { ws.stats[idx].label = e.target.value; markMutated(); });
        r.querySelector(".st-del").addEventListener("click", () => {
          ws.stats.splice(idx, 1);
          markMutated();
          renderStats();
        });
      });
    };
    renderStats();
    headBox.querySelector("#add-stat-btn").addEventListener("click", () => {
      ws.stats.push({ count: 10, suffix: "+", label: "New milestone" });
      markMutated();
      renderStats();
    });

    const renderFlts = () => {
      const wrap = headBox.querySelector("#flt-rep");
      wrap.innerHTML = (ws.filters || [])
        .map(
          (f, idx) => `
          <div class="rep-row" data-idx="${idx}">
            <div class="rep-row-fields cols-2">
              <div class="f-field"><input type="text" class="fl-id" placeholder="slug (e.g. travel)" value="${esc(f.id)}" ${f.id === "all" ? "readonly" : ""} /></div>
              <div class="f-field"><input type="text" class="fl-lbl" placeholder="Button Label" value="${esc(f.label)}" /></div>
            </div>
            ${f.id === "all" ? "" : `<button type="button" class="btn-sm btn-danger fl-del">✕</button>`}
          </div>`
        )
        .join("");
      wrap.querySelectorAll(".rep-row").forEach((r) => {
        const idx = +r.dataset.idx;
        r.querySelector(".fl-id").addEventListener("input", (e) => { ws.filters[idx].id = e.target.value.trim().toLowerCase(); markMutated(); });
        r.querySelector(".fl-lbl").addEventListener("input", (e) => { ws.filters[idx].label = e.target.value; markMutated(); });
        const del = r.querySelector(".fl-del");
        if (del) {
          del.addEventListener("click", () => {
            ws.filters.splice(idx, 1);
            markMutated();
            renderFlts();
          });
        }
      });
    };
    renderFlts();
    headBox.querySelector("#add-flt-btn").addEventListener("click", () => {
      ws.filters.push({ id: `cat-${ws.filters.length}`, label: "New Category" });
      markMutated();
      renderFlts();
    });
    root.appendChild(headBox);

    const prjBox = document.createElement("section");
    prjBox.className = "card-box";
    prjBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Portfolio Projects (${projects.length})</h3>
          <p>Showcase websites &amp; digital products built by Fixceylone</p>
        </div>
        <button type="button" class="btn-grad" id="add-prj-btn">+ Add Project</button>
      </div>
      <div class="item-grid">
        ${projects
          .map(
            (p, i) => `
          <article class="item-card" data-idx="${i}">
            <div class="item-media" style="--c1:${normHex(p.accent)};--c2:#0d101c">
              ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" />` : ""}
              <span class="item-pill">${esc(p.category)} · ${esc(p.year)}</span>
            </div>
            <div class="item-body">
              <h4>${esc(p.title)}</h4>
              <p>${esc(p.short)}</p>
              <div class="item-actions">
                <div class="item-order-btns">
                  <button type="button" class="btn-sm mv-up" ${i === 0 ? "disabled" : ""}>↑</button>
                  <button type="button" class="btn-sm mv-dn" ${i === projects.length - 1 ? "disabled" : ""}>↓</button>
                </div>
                <div class="item-edit-btns">
                  <button type="button" class="btn-sm ed-btn">Edit</button>
                  <button type="button" class="btn-sm btn-danger del-btn">Delete</button>
                </div>
              </div>
            </div>
          </article>`
          )
          .join("")}
      </div>
    `;

    prjBox.querySelector("#add-prj-btn").addEventListener("click", () => {
      openProjectModal(
        {
          id: `prj-${Date.now()}`,
          title: "",
          client: "",
          category: "Web Design",
          filters: ["design"],
          image: "",
          url: "example.com",
          accent: "#4f8bff",
          year: String(new Date().getFullYear()),
          short: "",
          desc: "",
          did: ["Custom responsive UI/UX design", "Fast SEO-friendly development"],
          results: [["+50%", "Enquiries"], ["98", "Lighthouse score"]],
          tags: ["Web Design", "Development"],
        },
        true,
        ws.filters,
        (created) => {
          projects.push(created);
          markMutated();
          renderActiveTab();
        }
      );
    });

    prjBox.querySelectorAll(".item-card").forEach((card) => {
      const i = +card.dataset.idx;
      card.querySelector(".mv-up").addEventListener("click", () => {
        if (i === 0) return;
        [projects[i - 1], projects[i]] = [projects[i], projects[i - 1]];
        markMutated();
        renderActiveTab();
      });
      card.querySelector(".mv-dn").addEventListener("click", () => {
        if (i >= projects.length - 1) return;
        [projects[i + 1], projects[i]] = [projects[i], projects[i + 1]];
        markMutated();
        renderActiveTab();
      });
      card.querySelector(".ed-btn").addEventListener("click", () => {
        openProjectModal(projects[i], false, ws.filters, (updated) => {
          projects[i] = updated;
          markMutated();
          renderActiveTab();
        });
      });
      card.querySelector(".del-btn").addEventListener("click", () => {
        if (!confirm(`Delete project "${projects[i].title}"?`)) return;
        projects.splice(i, 1);
        markMutated();
        renderActiveTab();
      });
    });

    root.appendChild(prjBox);
  }

  /* ================= 6. ABOUT & FOUNDER ================= */
  function renderAboutTab(root) {
    const ab = state.content.about;
    const f = ab.founder;

    const storyBox = document.createElement("section");
    storyBox.className = "card-box";
    storyBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>About Section &amp; Story</h3>
          <p>Tell visitors why Fixceylone exists and what makes you different</p>
        </div>
      </div>
      <div class="form-grid">
        <label class="f-field">
          <span>Eyebrow</span>
          <input type="text" id="ab-ey" value="${esc(ab.eyebrow)}" />
        </label>
        <label class="f-field">
          <span>Story Subheading</span>
          <input type="text" id="ab-sh" value="${esc(ab.storyHeading)}" />
        </label>
        <label class="f-field">
          <span>Heading — First Part</span>
          <input type="text" id="ab-tb" value="${esc(ab.titleBefore)}" />
        </label>
        <label class="f-field">
          <span>Heading — Gradient Highlight</span>
          <input type="text" id="ab-tg" value="${esc(ab.titleGradient)}" />
        </label>
        <label class="f-field span-2">
          <span>Story Paragraphs (separate paragraphs with a blank line)</span>
          <textarea id="ab-paras" rows="7">${esc((ab.storyParagraphs || []).join("\n\n"))}</textarea>
        </label>
        <label class="f-field">
          <span>Promise Bold Prefix</span>
          <input type="text" id="ab-pl" value="${esc(ab.promiseLabel)}" />
        </label>
        <label class="f-field">
          <span>Promise Statement</span>
          <input type="text" id="ab-pt" value="${esc(ab.promiseText)}" />
        </label>
      </div>
    `;
    storyBox.querySelector("#ab-ey").addEventListener("input", (e) => { ab.eyebrow = e.target.value; markMutated(); });
    storyBox.querySelector("#ab-sh").addEventListener("input", (e) => { ab.storyHeading = e.target.value; markMutated(); });
    storyBox.querySelector("#ab-tb").addEventListener("input", (e) => { ab.titleBefore = e.target.value; markMutated(); });
    storyBox.querySelector("#ab-tg").addEventListener("input", (e) => { ab.titleGradient = e.target.value; markMutated(); });
    storyBox.querySelector("#ab-paras").addEventListener("input", (e) => {
      ab.storyParagraphs = e.target.value.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
      markMutated();
    });
    storyBox.querySelector("#ab-pl").addEventListener("input", (e) => { ab.promiseLabel = e.target.value; markMutated(); });
    storyBox.querySelector("#ab-pt").addEventListener("input", (e) => { ab.promiseText = e.target.value; markMutated(); });
    root.appendChild(storyBox);

    // Why Cards + Steps
    const whyBox = document.createElement("section");
    whyBox.className = "card-box";
    whyBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>"Why Choose Us" Cards &amp; Ordering Steps</h3>
          <p>Value proposition cards and your 4-step process</p>
        </div>
        <button type="button" class="btn-sm" id="add-why-btn">+ Add Why Card</button>
      </div>
      <div class="rep-list" id="why-rep"></div>

      <div style="margin-top:24px">
        <div class="card-head" style="margin-bottom:12px">
          <label class="f-field" style="min-width:280px">
            <span>Process Steps Heading</span>
            <input type="text" id="ab-steps-h" value="${esc(ab.stepsHeading)}" />
          </label>
          <button type="button" class="btn-sm" id="add-step-btn">+ Add Step</button>
        </div>
        <div class="rep-list" id="steps-rep"></div>
      </div>
    `;
    whyBox.querySelector("#ab-steps-h").addEventListener("input", (e) => { ab.stepsHeading = e.target.value; markMutated(); });

    const renderWhys = () => {
      const wrap = whyBox.querySelector("#why-rep");
      wrap.innerHTML = (ab.whyCards || [])
        .map(
          (w, idx) => `
          <div class="rep-row" data-idx="${idx}">
            <div class="rep-row-fields cols-3">
              <div class="f-field"><input type="text" class="w-ic" placeholder="Emoji" value="${esc(w.icon)}" /></div>
              <div class="f-field"><input type="text" class="w-ti" placeholder="Card Title" value="${esc(w.title)}" /></div>
              <div class="f-field"><input type="text" class="w-tx" placeholder="Description" value="${esc(w.text)}" /></div>
            </div>
            <button type="button" class="btn-sm btn-danger w-del">✕</button>
          </div>`
        )
        .join("");
      wrap.querySelectorAll(".rep-row").forEach((r) => {
        const idx = +r.dataset.idx;
        r.querySelector(".w-ic").addEventListener("input", (e) => { ab.whyCards[idx].icon = e.target.value; markMutated(); });
        r.querySelector(".w-ti").addEventListener("input", (e) => { ab.whyCards[idx].title = e.target.value; markMutated(); });
        r.querySelector(".w-tx").addEventListener("input", (e) => { ab.whyCards[idx].text = e.target.value; markMutated(); });
        r.querySelector(".w-del").addEventListener("click", () => {
          ab.whyCards.splice(idx, 1);
          markMutated();
          renderWhys();
        });
      });
    };
    renderWhys();
    whyBox.querySelector("#add-why-btn").addEventListener("click", () => {
      ab.whyCards.push({ icon: "✨", title: "New Advantage", text: "Describe why clients love working with you." });
      markMutated();
      renderWhys();
    });

    const renderSteps = () => {
      const wrap = whyBox.querySelector("#steps-rep");
      wrap.innerHTML = (ab.orderSteps || [])
        .map(
          (s, idx) => `
          <div class="rep-row" data-idx="${idx}">
            <div class="rep-row-fields cols-3">
              <div class="f-field"><input type="text" class="os-num" placeholder="01" value="${esc(s.num)}" /></div>
              <div class="f-field"><input type="text" class="os-ti" placeholder="Step Title" value="${esc(s.title)}" /></div>
              <div class="f-field"><input type="text" class="os-tx" placeholder="Step Description" value="${esc(s.text)}" /></div>
            </div>
            <button type="button" class="btn-sm btn-danger os-del">✕</button>
          </div>`
        )
        .join("");
      wrap.querySelectorAll(".rep-row").forEach((r) => {
        const idx = +r.dataset.idx;
        r.querySelector(".os-num").addEventListener("input", (e) => { ab.orderSteps[idx].num = e.target.value; markMutated(); });
        r.querySelector(".os-ti").addEventListener("input", (e) => { ab.orderSteps[idx].title = e.target.value; markMutated(); });
        r.querySelector(".os-tx").addEventListener("input", (e) => { ab.orderSteps[idx].text = e.target.value; markMutated(); });
        r.querySelector(".os-del").addEventListener("click", () => {
          ab.orderSteps.splice(idx, 1);
          markMutated();
          renderSteps();
        });
      });
    };
    renderSteps();
    whyBox.querySelector("#add-step-btn").addEventListener("click", () => {
      const nextNum = String((ab.orderSteps?.length || 0) + 1).padStart(2, "0");
      ab.orderSteps.push({ num: nextNum, title: "Next Step", text: "Explain what happens at this stage." });
      markMutated();
      renderSteps();
    });
    root.appendChild(whyBox);

    // Founder & CTA Card
    const founderBox = document.createElement("section");
    founderBox.className = "card-box";
    founderBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Founder Profile &amp; Bottom CTA Banner</h3>
          <p>Update founder photo, bio, social profiles and consultation callout</p>
        </div>
      </div>
      <div class="form-grid">
        <div class="f-field span-2" id="f-photo-slot">
          <span>Founder Portrait Photo</span>
        </div>
        <label class="f-field">
          <span>Founder Name</span>
          <input type="text" id="f-name" value="${esc(f.name)}" />
        </label>
        <label class="f-field">
          <span>Role / Title</span>
          <input type="text" id="f-role" value="${esc(f.role)}" />
        </label>
        <label class="f-field">
          <span>Eyebrow Label</span>
          <input type="text" id="f-ey" value="${esc(f.eyebrow)}" />
        </label>
        <label class="f-field">
          <span>Availability Badge</span>
          <input type="text" id="f-badge" value="${esc(f.badge)}" />
        </label>
        <label class="f-field span-2">
          <span>Founder Quote (without quotation marks)</span>
          <textarea id="f-quote" rows="2">${esc(f.quote)}</textarea>
        </label>
        <label class="f-field span-2">
          <span>Founder Bio Paragraph</span>
          <textarea id="f-bio" rows="3">${esc(f.bio)}</textarea>
        </label>
        <label class="f-field">
          <span>LinkedIn URL</span>
          <input type="url" id="f-li" value="${esc(f.socials?.linkedin || "")}" />
        </label>
        <label class="f-field">
          <span>Facebook URL</span>
          <input type="url" id="f-fb" value="${esc(f.socials?.facebook || "")}" />
        </label>
        <label class="f-field span-2">
          <span>GitHub URL</span>
          <input type="url" id="f-gh" value="${esc(f.socials?.github || "")}" />
        </label>

        <label class="f-field">
          <span>Bottom CTA Heading</span>
          <input type="text" id="ac-ti" value="${esc(ab.cta.title)}" />
        </label>
        <label class="f-field">
          <span>Bottom CTA Primary Button</span>
          <input type="text" id="ac-pt" value="${esc(ab.cta.primaryText)}" />
        </label>
        <label class="f-field span-2">
          <span>Bottom CTA Description</span>
          <textarea id="ac-tx" rows="2">${esc(ab.cta.text)}</textarea>
        </label>
        <label class="f-field">
          <span>Facebook CTA Button Text</span>
          <input type="text" id="ac-fbt" value="${esc(ab.cta.fbText)}" />
        </label>
        <label class="f-field">
          <span>Facebook Page Link</span>
          <input type="url" id="ac-fbh" value="${esc(ab.cta.fbHref)}" />
        </label>
      </div>
    `;
    founderBox.querySelector("#f-photo-slot").appendChild(
      createUploadZone(f.photo, (url) => { f.photo = url; markMutated(); }, "Photo")
    );
    founderBox.querySelector("#f-name").addEventListener("input", (e) => { f.name = e.target.value; markMutated(); });
    founderBox.querySelector("#f-role").addEventListener("input", (e) => { f.role = e.target.value; markMutated(); });
    founderBox.querySelector("#f-ey").addEventListener("input", (e) => { f.eyebrow = e.target.value; markMutated(); });
    founderBox.querySelector("#f-badge").addEventListener("input", (e) => { f.badge = e.target.value; markMutated(); });
    founderBox.querySelector("#f-quote").addEventListener("input", (e) => { f.quote = e.target.value; markMutated(); });
    founderBox.querySelector("#f-bio").addEventListener("input", (e) => { f.bio = e.target.value; markMutated(); });
    founderBox.querySelector("#f-li").addEventListener("input", (e) => { f.socials.linkedin = e.target.value; markMutated(); });
    founderBox.querySelector("#f-fb").addEventListener("input", (e) => { f.socials.facebook = e.target.value; markMutated(); });
    founderBox.querySelector("#f-gh").addEventListener("input", (e) => { f.socials.github = e.target.value; markMutated(); });
    founderBox.querySelector("#ac-ti").addEventListener("input", (e) => { ab.cta.title = e.target.value; markMutated(); });
    founderBox.querySelector("#ac-pt").addEventListener("input", (e) => { ab.cta.primaryText = e.target.value; markMutated(); });
    founderBox.querySelector("#ac-tx").addEventListener("input", (e) => { ab.cta.text = e.target.value; markMutated(); });
    founderBox.querySelector("#ac-fbt").addEventListener("input", (e) => { ab.cta.fbText = e.target.value; markMutated(); });
    founderBox.querySelector("#ac-fbh").addEventListener("input", (e) => { ab.cta.fbHref = e.target.value; markMutated(); });

    root.appendChild(founderBox);
  }

  /* ================= 7. CONTACT & FOOTER ================= */
  function renderContactTab(root) {
    const ct = state.content.contact;
    const ft = state.content.footer;

    const contactBox = document.createElement("section");
    contactBox.className = "card-box";
    contactBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Contact Details &amp; Order Form</h3>
          <p>Phone, WhatsApp, email, location, opening hours &amp; selectable service chips</p>
        </div>
      </div>
      <div class="form-grid">
        <div class="f-field span-2" id="ct-bg-slot">
          <span>Contact Section Background Image</span>
        </div>
        <label class="f-field">
          <span>Eyebrow</span>
          <input type="text" id="ct-ey" value="${esc(ct.eyebrow)}" />
        </label>
        <label class="f-field">
          <span>Opening Hours Badge</span>
          <input type="text" id="ct-hrs" value="${esc(ct.hours)}" />
        </label>
        <label class="f-field">
          <span>Heading — First Part</span>
          <input type="text" id="ct-tb" value="${esc(ct.titleBefore)}" />
        </label>
        <label class="f-field">
          <span>Heading — Gradient Highlight</span>
          <input type="text" id="ct-tg" value="${esc(ct.titleGradient)}" />
        </label>
        <label class="f-field span-2">
          <span>Lead Paragraph</span>
          <textarea id="ct-lead" rows="2">${esc(ct.lead)}</textarea>
        </label>

        <label class="f-field">
          <span>Phone Display Number</span>
          <input type="text" id="ct-pd" value="${esc(ct.phoneDisplay)}" />
        </label>
        <label class="f-field">
          <span>Phone Dial Link (e.g. +94728797046)</span>
          <input type="text" id="ct-ph" value="${esc(ct.phoneHref)}" />
        </label>
        <label class="f-field">
          <span>Public Email Address</span>
          <input type="email" id="ct-em" value="${esc(ct.email)}" />
        </label>
        <label class="f-field">
          <span>Order Notification Email (FormSubmit)</span>
          <input type="email" id="ct-fsem" value="${esc(ct.formSubmitEmail)}" />
        </label>
        <label class="toggle-row span-2">
          <input type="checkbox" id="ct-fsen" ${ct.enableFormSubmit !== false ? "checked" : ""} />
          <span>Also forward new orders to email via FormSubmit (in addition to Admin Inbox)</span>
        </label>

        <label class="f-field">
          <span>Physical Address</span>
          <input type="text" id="ct-addr" value="${esc(ct.address)}" />
        </label>
        <label class="f-field">
          <span>Google Maps Link</span>
          <input type="url" id="ct-map" value="${esc(ct.mapUrl)}" />
        </label>
        <label class="f-field">
          <span>WhatsApp Direct Link</span>
          <input type="url" id="ct-wa" value="${esc(ct.whatsappUrl)}" />
        </label>
        <label class="f-field">
          <span>Facebook Page Link</span>
          <input type="url" id="ct-fb" value="${esc(ct.facebookUrl)}" />
        </label>

        <label class="f-field">
          <span>Form Card Heading</span>
          <input type="text" id="ct-ft" value="${esc(ct.formTitle)}" />
        </label>
        <label class="f-field">
          <span>Form Card Subtitle</span>
          <input type="text" id="ct-fs" value="${esc(ct.formSubtitle)}" />
        </label>
        <label class="f-field span-2">
          <span>Form Submit Button Text</span>
          <input type="text" id="ct-sub" value="${esc(ct.submitButtonText)}" />
        </label>
      </div>

      <div style="margin-top:22px">
        <div class="card-head" style="margin-bottom:10px">
          <div><h3>Order Form Service Chips</h3></div>
          <div style="display:flex;gap:8px">
            <button type="button" class="btn-sm" id="sync-chips-btn">↻ Sync from Services</button>
            <button type="button" class="btn-sm" id="add-chip-btn">+ Add Chip</button>
          </div>
        </div>
        <div class="rep-list" id="chips-rep"></div>
      </div>
    `;

    contactBox.querySelector("#ct-bg-slot").appendChild(
      createUploadZone(ct.bgImage, (url) => { ct.bgImage = url; markMutated(); }, "Background")
    );
    const bindCt = (id, key, isCheck = false) => {
      const el = contactBox.querySelector(`#${id}`);
      el.addEventListener(isCheck ? "change" : "input", () => {
        ct[key] = isCheck ? el.checked : el.value;
        markMutated();
      });
    };
    bindCt("ct-ey", "eyebrow");
    bindCt("ct-hrs", "hours");
    bindCt("ct-tb", "titleBefore");
    bindCt("ct-tg", "titleGradient");
    bindCt("ct-lead", "lead");
    bindCt("ct-pd", "phoneDisplay");
    bindCt("ct-ph", "phoneHref");
    bindCt("ct-em", "email");
    bindCt("ct-fsem", "formSubmitEmail");
    bindCt("ct-fsen", "enableFormSubmit", true);
    bindCt("ct-addr", "address");
    bindCt("ct-map", "mapUrl");
    bindCt("ct-wa", "whatsappUrl");
    bindCt("ct-fb", "facebookUrl");
    bindCt("ct-ft", "formTitle");
    bindCt("ct-fs", "formSubtitle");
    bindCt("ct-sub", "submitButtonText");

    const renderChips = () => {
      const wrap = contactBox.querySelector("#chips-rep");
      wrap.innerHTML = (ct.serviceChips || [])
        .map(
          (c, idx) => `
          <div class="rep-row" data-idx="${idx}">
            <div class="rep-row-fields cols-2">
              <div class="f-field"><input type="text" class="ch-lbl" placeholder="Chip Label (e.g. Web Design)" value="${esc(c.label)}" /></div>
              <div class="f-field"><input type="text" class="ch-val" placeholder="Submitted Value" value="${esc(c.value)}" /></div>
            </div>
            <button type="button" class="btn-sm btn-danger ch-del">✕</button>
          </div>`
        )
        .join("");
      wrap.querySelectorAll(".rep-row").forEach((r) => {
        const idx = +r.dataset.idx;
        r.querySelector(".ch-lbl").addEventListener("input", (e) => { ct.serviceChips[idx].label = e.target.value; markMutated(); });
        r.querySelector(".ch-val").addEventListener("input", (e) => { ct.serviceChips[idx].value = e.target.value; markMutated(); });
        r.querySelector(".ch-del").addEventListener("click", () => {
          ct.serviceChips.splice(idx, 1);
          markMutated();
          renderChips();
        });
      });
    };
    renderChips();
    contactBox.querySelector("#add-chip-btn").addEventListener("click", () => {
      ct.serviceChips.push({ label: "New Service", value: "New Service" });
      markMutated();
      renderChips();
    });
    contactBox.querySelector("#sync-chips-btn").addEventListener("click", () => {
      ct.serviceChips = (state.content.services || []).map((s) => ({
        value: s.title,
        label: s.title.replace(" Registration", "").replace(" Development", "").replace(" Management", ""),
      }));
      markMutated();
      renderChips();
      toast("Synced chips from your Services list!", "ok");
    });
    root.appendChild(contactBox);

    // Footer Box
    const footBox = document.createElement("section");
    footBox.className = "card-box";
    footBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Footer Section</h3>
          <p>Footer tagline, social icon links &amp; listed services</p>
        </div>
      </div>
      <div class="form-grid">
        <label class="f-field span-2">
          <span>Footer Brand Description</span>
          <textarea id="ft-desc" rows="2">${esc(ft.description)}</textarea>
        </label>
        <label class="f-field">
          <span>Footer Facebook URL</span>
          <input type="url" id="ft-fb" value="${esc(ft.socials?.facebook || "")}" />
        </label>
        <label class="f-field">
          <span>Footer WhatsApp URL</span>
          <input type="url" id="ft-wa" value="${esc(ft.socials?.whatsapp || "")}" />
        </label>
        <label class="f-field">
          <span>Footer LinkedIn URL</span>
          <input type="url" id="ft-li" value="${esc(ft.socials?.linkedin || "")}" />
        </label>
        <label class="f-field">
          <span>Footer GitHub URL</span>
          <input type="url" id="ft-gh" value="${esc(ft.socials?.github || "")}" />
        </label>
        <label class="f-field span-2">
          <span>Footer Services Column (one per line)</span>
          <textarea id="ft-svcs" rows="5">${esc((ft.serviceLinks || []).join("\n"))}</textarea>
        </label>
      </div>
    `;
    footBox.querySelector("#ft-desc").addEventListener("input", (e) => { ft.description = e.target.value; markMutated(); });
    footBox.querySelector("#ft-fb").addEventListener("input", (e) => { ft.socials.facebook = e.target.value; markMutated(); });
    footBox.querySelector("#ft-wa").addEventListener("input", (e) => { ft.socials.whatsapp = e.target.value; markMutated(); });
    footBox.querySelector("#ft-li").addEventListener("input", (e) => { ft.socials.linkedin = e.target.value; markMutated(); });
    footBox.querySelector("#ft-gh").addEventListener("input", (e) => { ft.socials.github = e.target.value; markMutated(); });
    footBox.querySelector("#ft-svcs").addEventListener("input", (e) => {
      ft.serviceLinks = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean);
      markMutated();
    });
    root.appendChild(footBox);
  }

  /* ================= 8. SETTINGS & BACKUP ================= */
  function renderSettingsTab(root) {
    const secBox = document.createElement("section");
    secBox.className = "card-box";
    secBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Admin Login Credentials</h3>
          <p>Update your studio username and password</p>
        </div>
      </div>
      <form id="pw-form" class="form-grid">
        <label class="f-field">
          <span>Admin Username</span>
          <input type="text" id="sec-user" value="${esc(state.user)}" required />
        </label>
        <label class="f-field">
          <span>Current Password *</span>
          <input type="password" id="sec-cur" required />
        </label>
        <label class="f-field">
          <span>New Password * (min 6 chars)</span>
          <input type="password" id="sec-new" minlength="6" required />
        </label>
        <div class="f-field" style="justify-content:flex-end">
          <button type="submit" class="btn-grad">Update Credentials</button>
        </div>
      </form>
    `;
    secBox.querySelector("#pw-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const newUsername = secBox.querySelector("#sec-user").value.trim();
      const currentPassword = secBox.querySelector("#sec-cur").value;
      const newPassword = secBox.querySelector("#sec-new").value;
      const res = await apiFetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "changePassword", newUsername, currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast(data.error || "Could not update password", "err");
        return;
      }
      if (data.token) sessionStorage.setItem("fx_token", data.token);
      state.user = data.username || newUsername;
      $("sb-username").textContent = state.user;
      $("sb-avatar").textContent = state.user.charAt(0).toUpperCase();
      secBox.querySelector("#sec-cur").value = "";
      secBox.querySelector("#sec-new").value = "";
      toast("Credentials updated securely!", "ok");
    });
    root.appendChild(secBox);

    const backupBox = document.createElement("section");
    backupBox.className = "card-box";
    backupBox.innerHTML = `
      <div class="card-head">
        <div>
          <h3>Backup, Import &amp; Factory Reset</h3>
          <p>Export a JSON snapshot of your entire website or restore defaults</p>
        </div>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        <button type="button" class="btn-outline" id="exp-json-btn">⬇ Export Site Backup (.json)</button>
        <label class="btn-outline" style="cursor:pointer">
          <input type="file" accept="application/json,.json" hidden id="imp-json-in" />
          ⬆ Import Backup (.json)
        </label>
        <button type="button" class="btn-outline btn-danger" id="reset-all-btn">↺ Reset to Factory Defaults</button>
      </div>
    `;
    backupBox.querySelector("#exp-json-btn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state.content, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `fixceylone-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
    backupBox.querySelector("#imp-json-in").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || typeof parsed !== "object") throw new Error("Invalid JSON");
        state.content = parsed;
        markMutated();
        renderActiveTab();
        toast("Backup loaded! Click 'Save & Publish' to make it live.", "ok");
      } catch {
        toast("Invalid backup JSON file", "err");
      }
    });
    backupBox.querySelector("#reset-all-btn").addEventListener("click", async () => {
      if (!confirm("Reset all website text, colors, services & projects back to original Fixceylone defaults?")) return;
      const res = await apiFetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.content) {
        state.content = json.content;
        state.savedSnapshot = JSON.stringify(json.content);
        setDirtyUI();
        updateSidebarBadges();
        renderActiveTab();
        toast("Restored factory defaults!", "ok");
      }
    });
    root.appendChild(backupBox);
  }

  /* ---------- Global Event Listeners ---------- */
  $("pw-toggle").addEventListener("click", () => {
    const inp = $("login-pass");
    const isPw = inp.type === "password";
    inp.type = isPw ? "text" : "password";
    $("pw-toggle").textContent = isPw ? "Hide" : "Show";
  });

  $("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = $("login-error");
    const btn = $("login-btn");
    errEl.hidden = true;
    btn.disabled = true;
    try {
      const username = $("login-user").value.trim();
      const password = $("login-pass").value;
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        errEl.textContent = data.error || "Invalid credentials";
        errEl.hidden = false;
        return;
      }
      if (data.token) sessionStorage.setItem("fx_token", data.token);
      $("login-pass").value = "";
      await enterDashboard(data.username || username);
    } catch {
      errEl.textContent = "Network error. Please try again.";
      errEl.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });

  $("logout-btn").addEventListener("click", async () => {
    sessionStorage.removeItem("fx_token");
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => {});
    showLogin();
  });

  $("sb-nav").addEventListener("click", (e) => {
    const btn = e.target.closest(".sb-link");
    if (btn && btn.dataset.tab) switchTab(btn.dataset.tab);
  });

  $("save-btn").addEventListener("click", saveAllContent);
  $("discard-btn").addEventListener("click", () => {
    if (!confirm("Discard unsaved edits?")) return;
    state.content = JSON.parse(state.savedSnapshot);
    setDirtyUI();
    updateSidebarBadges();
    renderActiveTab();
    toast("Reverted unsaved changes", "ok");
  });

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      if (!$("app-shell").hidden) {
        e.preventDefault();
        saveAllContent();
      }
    }
  });

  $("mob-menu-btn").addEventListener("click", () => {
    $("sidebar").classList.add("open");
    $("sidebar-backdrop").classList.add("open");
  });
  $("sb-close").addEventListener("click", () => {
    $("sidebar").classList.remove("open");
    $("sidebar-backdrop").classList.remove("open");
  });
  $("sidebar-backdrop").addEventListener("click", () => {
    $("sidebar").classList.remove("open");
    $("sidebar-backdrop").classList.remove("open");
  });

  /* ---------- Init Check ---------- */
  (async () => {
    try {
      const res = await apiFetch("/api/auth");
      const data = await res.json();
      if (data && data.authenticated) {
        await enterDashboard(data.username);
      } else {
        showLogin();
      }
    } catch {
      showLogin();
    }
  })();
})();
