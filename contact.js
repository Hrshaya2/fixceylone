/*
 * Fixceylone contact / order form
 * Sends the order straight to fixcelone@gmail.com using FormSubmit (no backend needed).
 * If that fails (offline, blocked), it falls back to opening the visitor's email app.
 */
(() => {
  const TO_EMAIL = "fixcelone@gmail.com";
  const ENDPOINT = `https://formsubmit.co/ajax/${TO_EMAIL}`;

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
      `mailto:${TO_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  form.addEventListener("input", (e) => e.target.classList.remove("invalid"));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = collect();
    if (d.honey) return; // bot
    if (!validate(d)) {
      setStatus("Please fill in your name, a valid email and a short message.", "err");
      return;
    }

    btn.disabled = true;
    btnLabel.textContent = "Sending…";
    setStatus("");

    try {
      const res = await fetch(ENDPOINT, {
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
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === "false" || json.success === false) throw new Error(json.message || "Failed");

      form.reset();
      setStatus("Thank you! Your request was sent — we'll get back to you within 24 hours. 🎉", "ok");
    } catch (err) {
      setStatus("Couldn't send automatically — opening your email app instead…", "err");
      mailtoFallback(d);
    } finally {
      btn.disabled = false;
      btnLabel.textContent = "Send my request";
    }
  });
})();
