/*
 * Fixceylone – Services section
 * - Infinite horizontal auto-scroll (pauses on hover, draggable)
 * - Hover: card expands and reveals a short summary
 * - Click: popup with full details
 *
 * IMAGES: set `image` for any service to a URL or local path, e.g.
 *   image: "images/web-design.jpg"
 * Leave it as "" to show the animated gradient placeholder.
 */
const SERVICES = [
  {
    title: "Custom Web Design",
    tag: "Design",
    icon: "M4 5h16v11H4zM8 20h8M12 16v4",
    colors: ["#e05420ff", "#37c8f5ff"],
    image: "images/Services/3eeec409466bb442adeed941ba352396.jpg",
    short: "Unique, on-brand websites designed from scratch — no generic templates.",
    highlights: ["Brand-matched UI", "Mobile-first layouts", "Figma prototypes"],
    lead: "Your website is often the first impression customers get. We design pixel-perfect, conversion-focused interfaces that reflect your brand and make visitors want to take action.",
    features: [
      "Brand discovery & moodboard",
      "Wireframes and interactive Figma prototype",
      "Responsive design for mobile, tablet & desktop",
      "Custom icons, illustrations & micro-animations",
      "Accessibility (WCAG) friendly colours & typography",
      "Unlimited revisions during the design phase",
    ],
    steps: ["Discovery call", "Wireframes", "Visual design", "Feedback & revisions", "Hand-off to development"],
    meta: [["Timeline", "1–3 weeks"], ["Deliverable", "Figma + assets"]],
  },
  {
    title: "Web Development",
    tag: "Development",
    icon: "M8 8l-4 4 4 4M16 8l4 4-4 4M13 6l-2 12",
    colors: ["#3fe0ff", "#4f8bff"],
    image: "images/Services/6ef98e0b6bf51dc4c72001feb56a8470.jpg",
    short: "Fast, secure and scalable websites & web apps built with modern tech.",
    highlights: ["React / Next.js / WordPress", "Lightning fast", "Easy to manage CMS"],
    lead: "We turn designs into fast, secure and SEO-ready websites and web applications — from business sites and e-commerce stores to custom booking systems and dashboards.",
    features: [
      "Business websites, e-commerce & web apps",
      "Content management system so you can edit easily",
      "Payment gateway & booking integrations",
      "Performance optimised (90+ Lighthouse score)",
      "SSL, backups & security hardening",
      "Hosting, domain setup & 1 month free support",
    ],
    steps: ["Planning & tech stack", "Development sprints", "Testing on all devices", "Launch", "Support & maintenance"],
    meta: [["Timeline", "2–6 weeks"], ["Stack", "React · Next.js · WP"]],
  },
  {
    title: "Search Engine Optimization",
    tag: "Marketing",
    icon: "M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5",
    colors: ["#c53522ff", "#3fe0ff"],
    image: "images/Services/62c761f54dcf0c6e5f07556016ab33d2.jpg",
    short: "Rank higher on Google and bring in customers who are already searching.",
    highlights: ["Keyword research", "On-page & technical SEO", "Monthly reports"],
    lead: "Get found by the people already searching for what you offer. Our SEO strategy combines technical fixes, quality content and local optimisation to grow your organic traffic month after month.",
    features: [
      "Full website SEO audit",
      "Keyword & competitor research",
      "On-page optimisation (titles, meta, headings, schema)",
      "Technical SEO: speed, indexing, sitemaps",
      "Local SEO for Sri Lankan & international markets",
      "Monthly ranking & traffic reports",
    ],
    steps: ["Audit", "Keyword strategy", "On-page fixes", "Content & backlinks", "Track & improve"],
    meta: [["Results", "3–6 months"], ["Billing", "Monthly"]],
  },
  {
    title: "Social Media Management",
    tag: "Facebook · TikTok",
    icon: "M7 10v4M12 7v10M17 4v16",
    colors: ["#ff6fb1", "#a66bff"],
    image: "images/Services/3fb4e67806fa52cfe51cabe807100a43.jpg",
    short: "Engaging Facebook & TikTok content that builds your audience and brand.",
    highlights: ["Content calendar", "Reels & TikTok videos", "Paid ad campaigns"],
    lead: "We handle your Facebook and TikTok presence end to end — planning, creating and posting scroll-stopping content, replying to your community and running targeted ads that drive real sales.",
    features: [
      "Facebook Page & TikTok account setup / optimisation",
      "Monthly content calendar",
      "Post designs, Reels and short-form videos",
      "Captions, hashtags & trend research",
      "Community management (comments & inbox)",
      "Facebook / TikTok ads with monthly analytics",
    ],
    steps: ["Brand & audience study", "Content plan", "Create & schedule", "Engage & advertise", "Report & optimise"],
    meta: [["Platforms", "Facebook · TikTok"], ["Billing", "Monthly"]],
  },
  {
    title: "Google Business Registration",
    tag: "Local presence",
    icon: "M4 10l8-6 8 6v10H4zM9 20v-6h6v6",
    colors: ["#f59e0b", "#ff6fb1"],
    image: "images/Services/d7f9f1fb2c031e7721b273a90eaa11bf.jpg",
    short: "Get your business verified on Google so customers can find & call you.",
    highlights: ["Profile setup & verification", "Photos & business hours", "Review strategy"],
    lead: "A verified Google Business Profile puts you on Google Search and Maps with your phone number, hours, photos and reviews. We set it up properly so you start getting calls and visits.",
    features: [
      "New Google Business Profile creation",
      "Verification support",
      "Category, services & keyword-rich description",
      "Professional photo upload & cover image",
      "Opening hours, contact & website links",
      "Review-collection QR code & reply templates",
    ],
    steps: ["Collect business info", "Create profile", "Verify", "Optimise", "Hand over access"],
    meta: [["Timeline", "3–14 days"], ["Type", "One-time"]],
  },
  {
    title: "Map Creation",
    tag: "Google Maps",
    icon: "M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12zM12 11a2 2 0 100-4 2 2 0 000 4z",
    colors: ["#ef4444", "#f59e0b"],
    image: "images/Services/8583cb08b434d45c81687630d98afb9d.jpg",
    short: "Put your location on Google Maps with accurate pins and directions.",
    highlights: ["Accurate map pin", "Directions & photos", "Website map embed"],
    lead: "Make sure customers can actually find you. We add or fix your location on Google Maps, add photos and details, and embed a custom map on your website.",
    features: [
      "Add new place / fix wrong location on Google Maps",
      "Accurate pin, address & plus code",
      "Photos, contact details & opening hours",
      "Custom styled map embed for your website",
      "Multi-location support for branches",
      "Directions link & QR code for marketing",
    ],
    steps: ["Location details", "Add / correct place", "Approval", "Website embed", "Done"],
    meta: [["Timeline", "2–7 days"], ["Type", "One-time"]],
  },
  {
    title: "TripAdvisor Creation",
    tag: "Tourism",
    icon: "M3 12a4 4 0 108 0 4 4 0 00-8 0zM13 12a4 4 0 108 0 4 4 0 00-8 0zM7 8l5-3 5 3",
    colors: ["#10b981", "#22c55e"],
    image: "images/Services/80370e19ff60505bd1290fe753aa5ecb.jpg",
    short: "List your hotel, restaurant or tour on TripAdvisor and win more travellers.",
    highlights: ["Listing setup & claim", "Attractive photos & copy", "Review management"],
    lead: "Perfect for Sri Lankan hotels, villas, restaurants and tour operators. We create and optimise your TripAdvisor listing so international travellers discover and trust you.",
    features: [
      "New TripAdvisor listing or claim existing one",
      "Owner account setup & verification",
      "Compelling description, amenities & categories",
      "Professional photo gallery",
      "Review-request cards & reply strategy",
      "Link with your website & Google profile",
    ],
    steps: ["Business details", "Create / claim listing", "Verify ownership", "Optimise listing", "Review growth plan"],
    meta: [["Best for", "Hotels · Tours · Food"], ["Type", "One-time"]],
  },
];

(() => {
  const track = document.getElementById("track");
  const marquee = document.getElementById("marquee");

  const svgIcon = (d, size = 26) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

  const mediaHTML = (s) =>
    s.image
      ? `<img src="${s.image}" alt="${s.title}" loading="lazy" />`
      : `<div class="placeholder" style="--c1:${s.colors[0]};--c2:${s.colors[1]}">${svgIcon(s.icon, 54)}</div>`;

  const cardHTML = (s, i) => `
    <article class="card" data-index="${i}" tabindex="0" style="--c1:${s.colors[0]};--c2:${s.colors[1]}">
      <div class="card-media">${mediaHTML(s)}</div>
      <div class="card-shade"></div>
      <div class="card-body">
        <div class="card-top">
          <span class="card-icon">${svgIcon(s.icon, 20)}</span>
          <span class="card-num">0${i + 1}</span>
        </div>
        <span class="card-tag">${s.tag}</span>
        <h3>${s.title}</h3>
        <div class="card-more"><div class="card-more-inner">
          <p>${s.short}</p>
          <ul>${s.highlights.map((h) => `<li>${h}</li>`).join("")}</ul>
          <span class="card-link">View details <span>→</span></span>
        </div></div>
      </div>
    </article>`;

  // Render two copies for a seamless infinite loop
  const set = SERVICES.map(cardHTML).join("");
  track.innerHTML = set + set;
  track.querySelectorAll(".card").forEach((c, i) => {
    if (i >= SERVICES.length) c.setAttribute("aria-hidden", "true");
  });

  /* ---------- Auto scroll ---------- */
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPEED = 0.45; // px per frame
  let offset = 0, loopWidth = 0, hovering = false, dragging = false, modalOpen = false;
  let velocity = 0;

  function measure() {
    // Width of the first set (measured with no card expanded)
    const cards = track.children;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    loopWidth = cards[SERVICES.length].offsetLeft - cards[0].offsetLeft;
    if (!loopWidth) loopWidth = track.scrollWidth / 2 + gap / 2;
  }

  function tick() {
    if (!dragging) {
      if (!hovering && !modalOpen && !reduceMotion) offset += SPEED;
      offset += velocity;
      velocity *= 0.92;
      if (Math.abs(velocity) < 0.05) velocity = 0;
    }
    if (loopWidth) {
      offset = ((offset % loopWidth) + loopWidth) % loopWidth;
    }
    track.style.transform = `translate3d(${-offset}px,0,0)`;
    requestAnimationFrame(tick);
  }

  marquee.addEventListener("mouseenter", () => (hovering = true));
  marquee.addEventListener("mouseleave", () => (hovering = false));

  // Drag / swipe support
  let startX = 0, lastX = 0, moved = 0;
  marquee.addEventListener("pointerdown", (e) => {
    dragging = true; moved = 0;
    startX = lastX = e.clientX;
    velocity = 0;
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    moved += Math.abs(dx);
    offset -= dx;
    velocity = -dx;
    if (moved > 6) marquee.classList.add("is-dragging");
  });
  window.addEventListener("pointerup", () => {
    dragging = false;
    setTimeout(() => marquee.classList.remove("is-dragging"), 0);
  });

  // Horizontal trackpad / shift+wheel scrolling
  marquee.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault();
      offset += e.deltaX;
    }
  }, { passive: false });

  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  measure();
  requestAnimationFrame(tick);

  /* ---------- Modal ---------- */
  const modal = document.getElementById("modal");
  const $ = (id) => document.getElementById(id);
  let lastFocus = null;

  function openModal(i) {
    const s = SERVICES[i];
    modal.style.setProperty("--c1", s.colors[0]);
    modal.style.setProperty("--c2", s.colors[1]);
    $("modal-media").innerHTML = mediaHTML(s);
    $("modal-tag").textContent = s.tag;
    $("modal-title").textContent = s.title;
    $("modal-lead").textContent = s.lead;
    $("modal-features").innerHTML = s.features.map((f) => `<li>${f}</li>`).join("");
    $("modal-steps").innerHTML = s.steps.map((st) => `<li>${st}</li>`).join("");
    $("modal-meta").innerHTML = s.meta
      .map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`)
      .join("");

    lastFocus = document.activeElement;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    modalOpen = true;
    modal.querySelector(".modal-close").focus();
  }

  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    modalOpen = false;
    lastFocus && lastFocus.focus();
  }

  track.addEventListener("click", (e) => {
    if (marquee.classList.contains("is-dragging")) return;
    const card = e.target.closest(".card");
    if (card) openModal(+card.dataset.index);
  });
  track.addEventListener("keydown", (e) => {
    const card = e.target.closest(".card");
    if (card && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      openModal(+card.dataset.index);
    }
  });
  modal.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalOpen) closeModal();
  });
})();
