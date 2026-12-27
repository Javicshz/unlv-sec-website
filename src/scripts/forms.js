// forms.js: sends any <form data-api-form="contact|newsletter|suggest">
// to the API as JSON and shows the result under the form.
//
// The API address comes from PUBLIC_API_BASE (default "/api"), so the
// same build works whether the API runs on Cloudflare, AWS or Node.
// Real validation and spam checks happen on the server; the checks here
// only give faster feedback.

const API = (import.meta.env.PUBLIC_API_BASE || "/api").replace(/\/$/, "");

function setNote(form, text, bad = false) {
  const note = form.querySelector(".form-note");
  if (!note) return;
  note.textContent = text;
  note.classList.toggle("bad", bad);
}

// Show the browser's own validation message beside each field.
function showErrors(form) {
  let firstInvalid = null;
  for (const el of form.querySelectorAll("input, textarea, select")) {
    const err = el.closest(".field")?.querySelector(".err");
    if (!el.checkValidity()) {
      firstInvalid ||= el;
      el.setAttribute("aria-invalid", "true");
      if (err) err.textContent = form.dataset.apiForm === "newsletter" && el.name === "consent"
        ? "Agree to receive SEC emails before subscribing." : el.validationMessage;
    } else {
      el.removeAttribute("aria-invalid");
      if (err) err.textContent = "";
    }
  }
  firstInvalid?.focus();
  return !firstInvalid;
}

let errorId = 0;
for (const form of document.querySelectorAll("form[data-api-form]")) {
  for (const el of form.querySelectorAll("input, textarea, select")) {
    const err = el.closest(".field")?.querySelector(".err");
    if (!err) continue;
    if (!err.id) {
      do { err.id = `form-error-${++errorId}`; }
      while (document.getElementById(err.id) !== err);
    }
    const describedBy = new Set((el.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean));
    describedBy.add(err.id);
    el.setAttribute("aria-describedby", [...describedBy].join(" "));
  }
  form.noValidate = true; // we show our own messages
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!showErrors(form)) { setNote(form, "Please fix the fields marked above.", true); return; }

    const data = Object.fromEntries(new FormData(form));
    // Cloudflare Turnstile puts its token in a hidden field with this name.
    if (data["cf-turnstile-response"]) { data.turnstileToken = data["cf-turnstile-response"]; delete data["cf-turnstile-response"]; }

    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    setNote(form, "Sending…");
    try {
      const res = await fetch(`${API}/${form.dataset.apiForm}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        form.reset();
        setNote(form, body.message || "Thanks! We got it.");
      } else {
        setNote(form, body.error || "Something went wrong. Please try again in a minute.", true);
      }
    } catch {
      setNote(form, "Could not reach the server. Check your connection or message us on Discord.", true);
    } finally {
      button.disabled = false;
      window.turnstile?.reset?.();
    }
  });
  // Clear a field's error as soon as it becomes valid.
  form.addEventListener("input", (e) => {
    if (e.target.checkValidity?.()) {
      e.target.removeAttribute("aria-invalid");
      const err = e.target.closest(".field")?.querySelector(".err");
      if (err) err.textContent = "";
    }
  });
}
