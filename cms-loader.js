/*
 * Fixceylone Dynamic CMS Hydrator
 * Fetches live content from /api/content and updates every section of the page seamlessly.
 */
(() => {
  const esc = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function applyTheme(theme) {
    if (!theme || typeof theme !== "object") return;
    const root = document.documentElement;
    const map = {
      bg: "--bg",
      text: "--text",
      muted: "--muted",
      blue: "--blue",
      purple: "--purple",
      pink: "--pink",
      cyan: "--cyan",
    };
    for (const [k, cssVar] of Object.entries(map)) {
      if (theme[k]) root.style.setProperty(cssVar, theme[k]);
    }
    const stops = document.querySelectorAll("#lg stop");
    if (stops.length >= 3) {
      if (theme.blue) stops[0].setAttribute("stop-color", theme.blue);
      if (theme.purple) stops[1].setAttribute("stop-color", theme.purple);
      if (theme.pink) stops[2].setAttribute("stop-color", theme.pink);
    }
  }

  function applySeoAndBrand(seo, brand) {
    if (seo?.title) document.title = seo.title;
    if (seo?.description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "description";
        document.head.appendChild(meta);
      }
      meta.content = seo.description;
    }
    if (brand?.name) {
      document.querySelectorAll(".logo span").forEach((el) => {
        el.textContent = brand.name;
      });
    }
    if (brand?.copyright) {
      const copy = document.querySelector(".footer-bottom .copy");
      if (copy) copy.textContent = brand.copyright;
    }
    if (brand?.locationBadge !== undefined) {
      const loc = document.querySelector(".footer-bottom-right > span");
      if (loc) loc.textContent = brand.locationBadge;
    }
    if (brand?.backToTopText) {
      const bt = document.querySelector(".footer-bottom-right .back-top");
      if (bt) bt.textContent = brand.backToTopText;
    }
  }

  function applyNav(nav) {
    if (!nav || typeof nav !== "object") return;
    if (Array.isArray(nav.links) && nav.links.length) {
      const desktopLinks = document.querySelector(".nav .links");
      if (desktopLinks) {
        desktopLinks.innerHTML = nav.links
          .map(
            (l, i) =>
              `<li><a href="${esc(l.href || "#")}" class="${i === 0 ? "active" : ""}">${esc(l.label)}</a></li>`
          )
          .join("");
      }
      const mobileMenu = document.getElementById("mobile-menu");
      if (mobileMenu) {
        const ctaLabel = nav.mobileCtaText || "Place an order →";
        const ctaHref = nav.mobileCtaHref || "#contact";
        mobileMenu.innerHTML =
          nav.links.map((l) => `<a href="${esc(l.href || "#")}">${esc(l.label)}</a>`).join("") +
          `<a href="${esc(ctaHref)}" class="mobile-cta">${esc(ctaLabel)}</a>`;
      }
    }
    const navCta = document.querySelector(".nav .btn-login");
    if (navCta) {
      if (nav.ctaText !== undefined) navCta.textContent = nav.ctaText;
      if (nav.ctaHref) navCta.setAttribute("href", nav.ctaHref);
    }
  }

  function applyHero(hero) {
    if (!hero || typeof hero !== "object") return;
    const badge = document.querySelector(".hero .badge");
    if (badge) {
      if (hero.badgeHref) badge.setAttribute("href", hero.badgeHref);
      if (hero.badgeText !== undefined) {
        badge.innerHTML = `<span class="badge-dot"></span> ${esc(hero.badgeText)} <span class="arrow">→</span>`;
      }
    }
    const title = document.querySelector(".hero .title");
    if (title && (hero.titleLine1 !== undefined || hero.titleGradient !== undefined)) {
      title.innerHTML = `${esc(hero.titleLine1 ?? "")} <br class="br" /><span class="gradient-text">${esc(hero.titleGradient ?? "")}</span>`;
    }
    const subtitle = document.querySelector(".hero .subtitle");
    if (subtitle && hero.subtitle !== undefined) {
      subtitle.innerHTML = String(hero.subtitle)
        .split("\n")
        .map((line) => esc(line))
        .join("<br />");
    }
    const primaryBtn = document.querySelector(".hero .ctas .btn-primary");
    if (primaryBtn) {
      if (hero.primaryCtaHref) primaryBtn.setAttribute("href", hero.primaryCtaHref);
      const span = primaryBtn.querySelector("span:first-child");
      if (span && hero.primaryCtaText !== undefined) span.textContent = hero.primaryCtaText;
    }
    const ghostBtn = document.querySelector(".hero .ctas .btn-ghost");
    if (ghostBtn) {
      ghostBtn.style.display = hero.showSecondaryCta === false ? "none" : "";
      if (hero.secondaryCtaHref) ghostBtn.setAttribute("href", hero.secondaryCtaHref);
      if (hero.secondaryCtaText !== undefined) {
        ghostBtn.innerHTML = `<span class="play">▶</span> ${esc(hero.secondaryCtaText)}`;
      }
    }
    const scrollEl = document.querySelector(".hero .scroll");
    if (scrollEl && hero.scrollText !== undefined) {
      scrollEl.innerHTML = `${esc(hero.scrollText)} <span>↓</span>`;
    }
  }

  function applyAbout(about) {
    if (!about || typeof about !== "object") return;
    const head = document.querySelector("#about .about-head");
    if (head) {
      const ey = head.querySelector(".eyebrow");
      const h2 = head.querySelector("h2");
      if (ey && about.eyebrow !== undefined) ey.textContent = about.eyebrow;
      if (h2 && (about.titleBefore !== undefined || about.titleGradient !== undefined)) {
        h2.innerHTML = `${esc(about.titleBefore ?? "")} <span class="gradient-text">${esc(about.titleGradient ?? "")}</span>`;
      }
    }

    const story = document.querySelector("#about .about-story");
    if (story) {
      const promiseHTML = `
        <div class="about-promise sr-in">
          <span class="badge-dot"></span>
          <p><strong>${esc(about.promiseLabel ?? "Our promise:")}</strong> ${esc(about.promiseText ?? "")}</p>
        </div>`;
      const paras = Array.isArray(about.storyParagraphs)
        ? about.storyParagraphs.map((p) => `<p>${esc(p)}</p>`).join("")
        : "";
      story.innerHTML = `<h3>${esc(about.storyHeading ?? "Our story")}</h3>${paras}${promiseHTML}`;
    }

    const whyGrid = document.querySelector("#about .why-grid");
    if (whyGrid && Array.isArray(about.whyCards)) {
      whyGrid.innerHTML = about.whyCards
        .map(
          (w) => `
          <div class="why-card sr-in">
            <span class="why-icon">${esc(w.icon || "✨")}</span>
            <h4>${esc(w.title || "")}</h4>
            <p>${esc(w.text || "")}</p>
          </div>`
        )
        .join("");
    }

    const orderSteps = document.querySelector("#about .order-steps");
    if (orderSteps) {
      const h3 = orderSteps.querySelector("h3");
      const ol = orderSteps.querySelector("ol");
      if (h3 && about.stepsHeading !== undefined) h3.textContent = about.stepsHeading;
      if (ol && Array.isArray(about.orderSteps)) {
        ol.innerHTML = about.orderSteps
          .map(
            (st, idx) => `
            <li class="sr-in">
              <span>${esc(st.num || String(idx + 1).padStart(2, "0"))}</span>
              <h4>${esc(st.title || "")}</h4>
              <p>${esc(st.text || "")}</p>
            </li>`
          )
          .join("");
      }
    }

    if (about.founder && typeof about.founder === "object") {
      const f = about.founder;
      const founderEl = document.querySelector("#about .founder");
      if (founderEl) {
        const img = founderEl.querySelector(".founder-photo img");
        if (img && f.photo) {
          img.src = f.photo;
          img.alt = `${f.name || "Founder"}, Fixceylone`;
        }
        const fBadge = founderEl.querySelector(".founder-badge");
        if (fBadge && f.badge !== undefined) {
          fBadge.innerHTML = `<span class="badge-dot"></span>${esc(f.badge)}`;
        }
        const fBody = founderEl.querySelector(".founder-body");
        if (fBody) {
          const ey = fBody.querySelector(".eyebrow");
          const h3 = fBody.querySelector("h3");
          const role = fBody.querySelector(".founder-role");
          const quote = fBody.querySelector("blockquote");
          const bio = fBody.querySelector("p:not(.founder-role)");
          if (ey && f.eyebrow !== undefined) ey.textContent = f.eyebrow;
          if (h3 && f.name !== undefined) h3.textContent = f.name;
          if (role && f.role !== undefined) role.textContent = f.role;
          if (quote && f.quote !== undefined) quote.textContent = `“${f.quote}”`;
          if (bio && f.bio !== undefined) bio.textContent = f.bio;

          if (f.socials) {
            const map = [
              ['a[aria-label="LinkedIn"]', f.socials.linkedin],
              ['a[aria-label="Facebook"]', f.socials.facebook],
              ['a[aria-label="GitHub"]', f.socials.github],
            ];
            map.forEach(([sel, url]) => {
              const a = fBody.querySelector(sel);
              if (a) {
                if (url) {
                  a.href = url;
                  a.style.display = "";
                } else {
                  a.style.display = "none";
                }
              }
            });
          }
        }
      }
    }

    if (about.cta && typeof about.cta === "object") {
      const ctaEl = document.querySelector("#about .order-cta");
      if (ctaEl) {
        const h3 = ctaEl.querySelector("h3");
        const p = ctaEl.querySelector("p");
        const prim = ctaEl.querySelector(".btn-primary");
        const fb = ctaEl.querySelector(".btn-fb");
        if (h3 && about.cta.title !== undefined) h3.textContent = about.cta.title;
        if (p && about.cta.text !== undefined) p.textContent = about.cta.text;
        if (prim) {
          if (about.cta.primaryHref) prim.href = about.cta.primaryHref;
          const sp = prim.querySelector("span:first-child");
          if (sp && about.cta.primaryText) sp.textContent = about.cta.primaryText;
        }
        if (fb) {
          if (about.cta.fbHref) {
            fb.href = about.cta.fbHref;
            fb.style.display = "";
          } else {
            fb.style.display = "none";
          }
          if (about.cta.fbText) {
            const svg = fb.querySelector("svg")?.outerHTML || "";
            fb.innerHTML = `${svg} ${esc(about.cta.fbText)}`;
          }
        }
      }
    }
  }

  function applyContactAndFooter(contact, footer) {
    if (contact && typeof contact === "object") {
      const bg = document.querySelector("#contact .contact-bg");
      if (bg && contact.bgImage) {
        bg.style.backgroundImage = `url("${CSS.escape ? contact.bgImage.replace(/"/g, '\\"') : contact.bgImage}")`;
      }
      const info = document.querySelector("#contact .contact-info");
      if (info) {
        const ey = info.querySelector(".eyebrow");
        const h2 = info.querySelector("h2");
        const lead = info.querySelector(".contact-lead");
        if (ey && contact.eyebrow !== undefined) ey.textContent = contact.eyebrow;
        if (h2 && (contact.titleBefore !== undefined || contact.titleGradient !== undefined)) {
          h2.innerHTML = `${esc(contact.titleBefore ?? "")} <span class="gradient-text">${esc(contact.titleGradient ?? "")}</span>`;
        }
        if (lead && contact.lead !== undefined) lead.textContent = contact.lead;

        const cards = info.querySelectorAll(".info-list .info-card");
        if (cards[0]) {
          cards[0].href = `tel:${contact.phoneHref || contact.phoneDisplay || ""}`;
          const sm = cards[0].querySelector("small");
          const st = cards[0].querySelector("strong");
          if (sm && contact.phoneLabel !== undefined) sm.textContent = contact.phoneLabel;
          if (st && contact.phoneDisplay !== undefined) st.textContent = contact.phoneDisplay;
        }
        if (cards[1]) {
          cards[1].href = `mailto:${contact.email || ""}`;
          const sm = cards[1].querySelector("small");
          const st = cards[1].querySelector("strong");
          if (sm && contact.emailLabel !== undefined) sm.textContent = contact.emailLabel;
          if (st && contact.email !== undefined) st.textContent = contact.email;
        }
        if (cards[2]) {
          if (contact.mapUrl) cards[2].href = contact.mapUrl;
          const sm = cards[2].querySelector("small");
          const st = cards[2].querySelector("strong");
          if (sm && contact.addressLabel !== undefined) sm.textContent = contact.addressLabel;
          if (st && contact.address !== undefined) st.textContent = contact.address;
        }

        const waBtn = info.querySelector(".contact-quick .quick.wa");
        if (waBtn) {
          if (contact.whatsappUrl) {
            waBtn.href = contact.whatsappUrl;
            waBtn.style.display = "";
          } else {
            waBtn.style.display = "none";
          }
        }
        const fbBtn = info.querySelector(".contact-quick .quick.fb");
        if (fbBtn) {
          if (contact.facebookUrl) {
            fbBtn.href = contact.facebookUrl;
            fbBtn.style.display = "";
          } else {
            fbBtn.style.display = "none";
          }
        }
        const hoursEl = info.querySelector(".contact-hours");
        if (hoursEl && contact.hours !== undefined) {
          hoursEl.innerHTML = `<span class="badge-dot"></span> ${esc(contact.hours)}`;
        }
      }

      const form = document.getElementById("contact-form");
      if (form) {
        const fh3 = form.querySelector(".form-head h3");
        const fp = form.querySelector(".form-head p");
        if (fh3 && contact.formTitle !== undefined) fh3.textContent = contact.formTitle;
        if (fp && contact.formSubtitle !== undefined) fp.textContent = contact.formSubtitle;

        const chips = document.getElementById("service-chips");
        if (chips && Array.isArray(contact.serviceChips) && contact.serviceChips.length) {
          chips.innerHTML = contact.serviceChips
            .map(
              (c) =>
                `<label><input type="checkbox" name="services" value="${esc(c.value)}" /><i>${esc(c.label)}</i></label>`
            )
            .join("");
        }
        const btnLbl = form.querySelector(".form-submit .label");
        if (btnLbl && contact.submitButtonText) {
          btnLbl.textContent = contact.submitButtonText;
        }
      }

      if (typeof window.updateFixceyloneContactConfig === "function") {
        window.updateFixceyloneContactConfig(contact);
      }
    }

    if (footer && typeof footer === "object") {
      const desc = document.querySelector(".footer-desc");
      if (desc && footer.description !== undefined) desc.textContent = footer.description;

      if (footer.socials) {
        const sMap = [
          ['.footer-socials a[aria-label="Fixceylone Facebook"]', footer.socials.facebook],
          ['.footer-socials a[aria-label="WhatsApp"]', footer.socials.whatsapp],
          ['.footer-socials a[aria-label="LinkedIn"]', footer.socials.linkedin],
          ['.footer-socials a[aria-label="GitHub"]', footer.socials.github],
        ];
        sMap.forEach(([sel, url]) => {
          const a = document.querySelector(sel);
          if (a) {
            if (url) {
              a.href = url;
              a.style.display = "";
            } else {
              a.style.display = "none";
            }
          }
        });
      }

      const cols = document.querySelectorAll(".footer .footer-col");
      if (cols[0] && Array.isArray(footer.navLinks)) {
        const ul = cols[0].querySelector("ul");
        if (ul) {
          ul.innerHTML = footer.navLinks
            .map((l) => `<li><a href="${esc(l.href || "#")}">${esc(l.label)}</a></li>`)
            .join("");
        }
      }
      if (cols[1] && Array.isArray(footer.serviceLinks)) {
        const ul = cols[1].querySelector("ul");
        if (ul) {
          ul.innerHTML = footer.serviceLinks
            .map((s) => `<li><a href="#services">${esc(s)}</a></li>`)
            .join("");
        }
      }
      if (cols[2] && contact) {
        const ul = cols[2].querySelector("ul.footer-contact");
        if (ul) {
          ul.innerHTML = `
            <li><a href="tel:${esc(contact.phoneHref || contact.phoneDisplay || "")}">${esc(contact.phoneDisplay || "")}</a></li>
            <li><a href="mailto:${esc(contact.email || "")}">${esc(contact.email || "")}</a></li>
            <li><span>${esc(contact.address || "")}</span></li>
            <li><span>${esc(contact.hoursShort || contact.hours || "")}</span></li>`;
        }
      }
    }
  }

  async function init() {
    try {
      const res = await fetch("/api/content", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || typeof data !== "object") return;

      applyTheme(data.theme);
      applySeoAndBrand(data.seo, data.brand);
      applyNav(data.nav);
      applyHero(data.hero);

      if (typeof window.renderFixceyloneServices === "function") {
        window.renderFixceyloneServices(data.services, data.servicesSection);
      }
      if (typeof window.renderFixceyloneWork === "function") {
        window.renderFixceyloneWork(data.projects, data.workSection);
      }

      applyAbout(data.about);
      applyContactAndFooter(data.contact, data.footer);
    } catch {
      // Keep built-in defaults if offline
    }
  }

  init();
})();
