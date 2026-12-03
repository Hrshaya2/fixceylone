/*
 * Fixceylone contact / order form
 * Saves orders directly to Fixceylone CMS (/api/orders) so they appear in the Admin Dashboard,
 * AND optionally sends email notification via FormSubmit.
 */
(() => {
  let toEmail = "fixcelone@gmail.com";
  let enableFormSubmit = true;
  let defaultBtnText = "Send my request";

  window.updateFixceyloneContactConfig = (cfg) => {
    if (!cfg || typeof cfg !== "object") return;
    if (cfg.formSubmitEmail || cfg.email) {
      toEmail = cfg.formSubmitEmail || cfg.email;
    }
    if (typeof cfg.enableFormSubmit === "boolean") {
      enableFormSubmit = cfg.enableFormSubmit;
    }
    if (cfg.submitButtonText) {
      defaultBtnText = cfg.submitButtonText;
    }
  };

  const form = document.getElementById("contact-form");
  if (!form) return;
  const status = document.getElementById("form-status");
  const btn = form.querySelector(".form-submit");
  const btnLabel = btn.querySelector(".label");

  const setStatus = (msg, type = "") => {
    status.textContent = msg;
    status.className = "form-status" + (type ? " " + type : "");
  };

  function collect() {
    const fd = new FormData(form);
    return {
      name: (fd.get("name") || "").trim(),
      email: (fd.get("email") || "").trim(),
      phone: (fd.get("phone") || "").trim(),
      servicesList: fd.getAll("services"),
      services: fd.getAll("services").join(", ") || "Not specified",
      message: (fd.get("message") || "").trim(),
      honey: fd.get("_honey"),
    };
  }

  function validate(d) {
    let ok = true;
    const mark = (name, bad) => {
      form.elements[name].classList.toggle("invalid", bad);
      if (bad) ok = false;
    };
    mark("name", !d.name);
    mark("email", !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email));
    mark("message", d.message.length < 5);
    return ok;
  }

  function mailtoFallback(d) {
    const subject = `New order request from ${d.name}`;
    const body =
      `Name: ${d.name}\nEmail: ${d.email}\nPhone: ${d.phone || "-"}\n` +
      `Services: ${d.services}\n\nMessage:\n${d.message}`;
    window.location.href =
      `mailto:${toEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  form.addEventListener("input", (e) => e.target.classList.remove("invalid"));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = collect();
    if (d.honey) return;
    if (!validate(d)) {
      setStatus("Please fill in your name, a valid email and a short message.", "err");
      return;
    }

    btn.disabled = true;
    btnLabel.textContent = "Sending…";
    setStatus("");

    const cmsPromise = fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: d.name,
        email: d.email,
        phone: d.phone,
        services: d.servicesList,
        message: d.message,
        _honey: d.honey,
      }),
    }).then(async (r) => {
      if (!r.ok) throw new Error("CMS order save failed");
      return r.json();
    });

    const emailPromise = enableFormSubmit
      ? fetch(`https://formsubmit.co/ajax/${encodeURIComponent(toEmail)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: `New order request from ${d.name} — Fixceylone website`,
            _replyto: d.email,
            _template: "table",
            _captcha: "false",
            Name: d.name,
            Email: d.email,
            Phone: d.phone || "-",
            Services: d.services,
            Message: d.message,
          }),
        }).then(async (r) => {
          const json = await r.json().catch(() => ({}));
          if (!r.ok || json.success === "false" || json.success === false) {
            throw new Error("FormSubmit failed");
          }
          return json;
        })
      : Promise.reject(new Error("FormSubmit disabled"));

    const [cmsRes, emailRes] = await Promise.allSettled([cmsPromise, emailPromise]);

    if (cmsRes.status === "fulfilled" || emailRes.status === "fulfilled") {
      form.reset();
      setStatus("Thank you! Your request was sent — we'll get back to you within 24 hours. 🎉", "ok");
    } else {
      setStatus("Couldn't send automatically — opening your email app instead…", "err");
      mailtoFallback(d);
    }

    btn.disabled = false;
    btnLabel.textContent = defaultBtnText;
  });
})();
