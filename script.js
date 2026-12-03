/*
 * Fixceylone hero background
 * Google AI Studio–style animation: flowing luminous wave lines,
 * twinkling particles, and a soft glow that follows the cursor.
 */
(() => {
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let w, h, dpr, particles = [];
  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

  const palette = [
    [79, 139, 255],  // blue
    [166, 107, 255], // purple
    [255, 111, 177], // pink
    [63, 224, 255],  // cyan
  ];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
  }

  function initParticles() {
    const count = Math.floor((w * h) / 9000);
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.4 + 0.3,
      vx: (Math.random() - 0.5) * 0.15,
      vy: -Math.random() * 0.25 - 0.05,
      phase: Math.random() * Math.PI * 2,
      c: palette[Math.floor(Math.random() * palette.length)],
    }));
  }

  // Flowing ribbon of sine waves (the signature "AI" light streams)
  function drawWaves(t) {
    const lines = 22;
    const baseY = h * 0.62;
    const parallaxX = (mouse.x - 0.5) * 60;
    const parallaxY = (mouse.y - 0.5) * 40;

    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < lines; i++) {
      const p = i / (lines - 1);
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, `rgba(79,139,255,0)`);
      grad.addColorStop(0.2, `rgba(79,139,255,${0.08 + 0.18 * (1 - p)})`);
      grad.addColorStop(0.5, `rgba(166,107,255,${0.12 + 0.2 * p})`);
      grad.addColorStop(0.8, `rgba(255,111,177,${0.08 + 0.18 * p})`);
      grad.addColorStop(1, `rgba(255,111,177,0)`);

      ctx.beginPath();
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.1;

      const amp = 40 + 70 * Math.sin(p * Math.PI);
      const speed = t * 0.00035;
      for (let x = -20; x <= w + 20; x += 8) {
        const nx = x / w;
        const y =
          baseY + parallaxY +
          Math.sin(nx * 3.2 + speed * 2 + p * 2.2) * amp +
          Math.sin(nx * 7.0 - speed * 3 + p * 4.0) * (amp * 0.25) +
          Math.cos(nx * 1.4 + speed + p) * 30 +
          (p - 0.5) * 120;
        if (x === -20) ctx.moveTo(x + parallaxX, y);
        else ctx.lineTo(x + parallaxX, y);
      }
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  function drawParticles(t) {
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
      if (p.x < -5) p.x = w + 5;
      if (p.x > w + 5) p.x = -5;

      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.002 + p.phase));
      const [r, g, b] = p.c;
      ctx.beginPath();
      ctx.fillStyle = `rgba(${r},${g},${b},${twinkle * 0.9})`;
      ctx.shadowColor = `rgba(${r},${g},${b},1)`;
      ctx.shadowBlur = 8;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  function drawCursorGlow() {
    const x = mouse.x * w, y = mouse.y * h;
    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.35);
    g.addColorStop(0, "rgba(140,120,255,0.18)");
    g.addColorStop(1, "rgba(140,120,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function frame(t) {
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;

    ctx.clearRect(0, 0, w, h);
    drawCursorGlow();
    drawWaves(t);
    drawParticles(t);

    if (!reduceMotion) requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    mouse.tx = e.clientX / window.innerWidth;
    mouse.ty = e.clientY / window.innerHeight;
  });

  resize();
  requestAnimationFrame(frame);
})();

/* Navbar: stronger background after scrolling + highlight active section link */
(() => {
  const navWrap = document.querySelector(".nav-wrap");
  const links = [...document.querySelectorAll(".links a")];
  const sections = links
    .map((a) => (a.getAttribute("href") || "").startsWith("#") && a.getAttribute("href").length > 1
      ? document.querySelector(a.getAttribute("href")) : null);

  function onScroll() {
    navWrap.classList.toggle("scrolled", window.scrollY > 40);

    // Active link = last section whose top passed the middle of the screen
    let active = 0;
    sections.forEach((sec, i) => {
      if (sec && sec.getBoundingClientRect().top < window.innerHeight * 0.4) active = i;
    });
    links.forEach((a, i) => a.classList.toggle("active", i === active));
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile menu drawer */
  const menuBtn = document.getElementById("menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  if (menuBtn && mobileMenu) {
    const setOpen = (open) => {
      navWrap.classList.toggle("menu-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      mobileMenu.setAttribute("aria-hidden", String(!open));
    };

    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(!navWrap.classList.contains("menu-open"));
    });

    mobileMenu.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("click", (e) => {
      if (!navWrap.contains(e.target)) setOpen(false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
  }
})();

/* Scroll-reveal animations (About & Contact) + subtle Contact background parallax */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items = document.querySelectorAll("[data-sr]");
  if (reduceMotion || !items.length) return;

  document.documentElement.classList.add("js-sr");

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add("sr-in");
        io.unobserve(en.target);
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
  );

  items.forEach((el) => io.observe(el));

  /* Gentle scroll parallax on the Contact background image */
  const contact = document.getElementById("contact");
  const contactBg = contact && contact.querySelector(".contact-bg");
  if (contact && contactBg) {
    let ticking = false;
    const updateParallax = () => {
      ticking = false;
      const rect = contact.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom < 0 || rect.top > vh) return;
      const progress = (vh - rect.top) / (vh + rect.height) - 0.5; // -0.5 .. 0.5
      contactBg.style.setProperty("--py", `${(progress * -44).toFixed(1)}px`);
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateParallax);
      }
    }, { passive: true });
    updateParallax();
  }
})();
