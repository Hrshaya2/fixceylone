/*
 * Fixceylone – Work / Portfolio section
 * Edit the PROJECTS array to change projects. Images live in images/work/.
 */
const PROJECTS = [
  {
    title: "Visit Tokyo",
    client: "Travel agency website",
    category: "Travel & Tourism",
    filters: ["travel", "design"],
    image: "images/work/visit-tokyo.jpg",
    url: "visittokyo.travel",
    accent: "#ff7a45",
    year: "2026",
    short: "A cinematic, dark-themed travel site that showcases Japan's most iconic destinations and popular tours.",
    desc: "A tour operator wanted a website that feels as atmospheric as Japan itself. We designed a moody, full-screen experience with a slide-based hero, curated tour cards and a video storytelling section that inspires travellers to book.",
    did: [
      "Full-screen slider hero with destination counter",
      "Popular tours carousel with hover details",
      "Video storytelling section with inline players",
      "Fully responsive layout & multilingual-ready",
    ],
    results: [["+68%", "Tour enquiries"], ["2.4×", "Time on site"], ["1.1s", "Load time"]],
    tags: ["Web Design", "Development", "SEO"],
  },
  {
    title: "Flash Tours",
    client: "Adventure travel landing page",
    category: "Landing Page",
    filters: ["travel", "landing"],
    image: "images/work/flash-travel.jpg",
    url: "flashtours.com",
    accent: "#3fe0d0",
    year: "2026",
    short: "A nature-inspired landing page for national park tours with bold typography and video highlights.",
    desc: "Flash Tours sells guided trips to national parks. We created a high-impact landing page that leads with breathtaking scenery, highlights the most popular tours, and uses a video gallery to show the real experience.",
    did: [
      "Conversion-focused landing page structure",
      "Highlighted 'featured tour' card interactions",
      "Video gallery grid with lightbox playback",
      "Social media integration & ad tracking pixels",
    ],
    results: [["+52%", "Conversion rate"], ["-35%", "Bounce rate"], ["95", "Lighthouse score"]],
    tags: ["Landing Page", "Social Media", "Ads"],
  },
  {
    title: "Verola Studios",
    client: "Adventure & nature tours — Kerala",
    category: "Travel & Tourism",
    filters: ["travel", "design"],
    image: "images/work/verola-adventure.jpg",
    url: "verolastudios.com",
    accent: "#f5c542",
    year: "2025",
    short: "A bold adventure-travel website with destination cards and a clear 'why choose us' story.",
    desc: "Verola Studios offers adventure and nature trips. We designed an energetic website with a striking typographic hero, 'Wonders of Nature' destination cards and a trust-building section that answers why travellers should book with them.",
    did: [
      "Big typographic hero with outdoor photography",
      "Destination cards with short travel stories",
      "Trust section: reviews, 24/7 support & guarantees",
      "Google Business Profile & TripAdvisor listing",
    ],
    results: [["+80%", "Organic traffic"], ["4.9★", "Google rating"], ["#1", "Local search rank"]],
    tags: ["Web Design", "Google Business", "TripAdvisor"],
  },
  {
    title: "Epic Islands",
    client: "Destination storytelling site",
    category: "UI / UX Design",
    filters: ["design", "landing"],
    image: "images/work/epic-islands.jpg",
    url: "epic-islands.travel",
    accent: "#1fa58a",
    year: "2025",
    short: "An editorial, map-driven experience that tells the story of remote island destinations.",
    desc: "Epic needed a fresh, editorial way to present its island destinations. We combined watercolour-style art direction with an interactive illustrated map, so visitors can explore distances and locations before choosing their next trip.",
    did: [
      "Editorial art direction with watercolour transitions",
      "Custom illustrated & interactive destination map",
      "'Watch the film' hero video integration",
      "Map creation & location pins on Google Maps",
    ],
    results: [["3.1×", "Pages per visit"], ["+44%", "Newsletter sign-ups"], ["A+", "Accessibility"]],
    tags: ["UI / UX", "Map Creation", "Development"],
  },
];

(() => {
  const grid = document.getElementById("work-grid");
  const filters = document.getElementById("work-filters");

  grid.innerHTML = PROJECTS.map((p, i) => `
    <article class="work-card" data-index="${i}" data-filters="${p.filters.join(" ")}" tabindex="0" style="--accent:${p.accent}">
      <div class="work-frame">
        <div class="browser-bar"><i></i><i></i><i></i><span>${p.url}</span></div>
        <div class="work-shot">
          <img src="${p.image}" alt="${p.title} website design" loading="lazy" />
          <span class="work-view">View project <b>↗</b></span>
        </div>
      </div>
      <div class="work-info">
        <div class="work-meta"><span>${p.category}</span><span>${p.year}</span></div>
        <h3>${p.title} <em>— ${p.client}</em></h3>
        <p>${p.short}</p>
        <div class="work-tags">${p.tags.map((t) => `<span>${t}</span>`).join("")}</div>
      </div>
    </article>`).join("");

  /* ---------- Filters ---------- */
  filters.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    filters.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b === btn));
    const f = btn.dataset.filter;
    grid.querySelectorAll(".work-card").forEach((card) => {
      const show = f === "all" || card.dataset.filters.split(" ").includes(f);
      card.classList.toggle("hidden", !show);
    });
  });

  /* ---------- Scroll reveal + counters ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      if (en.target.dataset.count) animateCount(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: 0.2 });
  grid.querySelectorAll(".work-card").forEach((c, i) => {
    c.style.transitionDelay = `${(i % 2) * 0.12}s`;
    io.observe(c);
  });
  document.querySelectorAll(".work-stats [data-count]").forEach((el) => io.observe(el));

  function animateCount(el) {
    const end = +el.dataset.count, suffix = el.dataset.suffix || "+";
    const t0 = performance.now(), dur = 1600;
    const step = (t) => {
      const k = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Modal ---------- */
  const modal = document.getElementById("work-modal");
  const $ = (id) => document.getElementById(id);
  let lastFocus = null;

  function open(i) {
    const p = PROJECTS[i];
    modal.style.setProperty("--c1", p.accent);
    modal.style.setProperty("--c2", p.accent);
    $("wm-img").src = p.image;
    $("wm-img").alt = `${p.title} full page design`;
    $("wm-url").textContent = p.url;
    $("wm-scroll").scrollTop = 0;
    $("wm-cat").textContent = `${p.category} · ${p.year}`;
    $("wm-title").textContent = p.title;
    $("wm-desc").textContent = p.desc;
    $("wm-info").innerHTML = [["Client", p.client], ["Year", p.year], ["Services", p.tags.join(", ")]]
      .map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join("");
    $("wm-did").innerHTML = p.did.map((d) => `<li>${d}</li>`).join("");
    $("wm-results").innerHTML = p.results
      .map(([n, l]) => `<div><strong>${n}</strong><span>${l}</span></div>`).join("");
    $("wm-tags").innerHTML = p.tags.map((t) => `<span>${t}</span>`).join("");

    lastFocus = document.activeElement;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    modal.querySelector(".modal-close").focus();
  }
  function close() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    lastFocus && lastFocus.focus();
  }

  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".work-card");
    if (card) open(+card.dataset.index);
  });
  grid.addEventListener("keydown", (e) => {
    const card = e.target.closest(".work-card");
    if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(+card.dataset.index); }
  });
  modal.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) close();
  });
})();
