// rebel-repo.js: switches the Rebel REPO form between "Student" and
// "Business": labels, the role or project-type list, the resume upload
// (students only) and the hint text.
// The "I'm a student" and "I'm a business" buttons pick the option too.
const form = document.querySelector("[data-repo-form]");
if (form) {
  const hints = {
    student: "What would you like to build or learn? Any experience you want to mention?",
    client: "What does your business do, and what would you like built? Any deadline we should know about?",
  };
  const apply = () => {
    const who = form.querySelector("input[name=audience]:checked").value;
    // Hidden parts are also disabled, so their required fields are skipped.
    const show = (sel, on) => form.querySelectorAll(sel).forEach((el) => {
      el.hidden = !on;
      for (const x of [el, ...el.querySelectorAll("input, select")]) if ("disabled" in x) x.disabled = !on;
    });
    show("[data-for-student]", who === "student");
    show("[data-for-client]", who === "client");
    if (who === "client") { file.value = ""; data.value = ""; } // businesses send no resume
    form.querySelector("[data-role]").value = "";
    form.querySelector("[data-msg]").placeholder = hints[who];
  };
  form.addEventListener("change", (e) => { if (e.target.name === "audience") apply(); });
  // Resume: read the PDF into the hidden "resume" field as a data: URL.
  // The API checks again that it is a real PDF under 2 MB.
  const file = form.querySelector("[data-resume]"), data = form.querySelector("[data-resume-data]");
  const err = file.closest(".field").querySelector(".err");
  file.addEventListener("change", () => {
    data.value = ""; err.textContent = "";
    const f = file.files?.[0];
    if (!f) return;
    if (f.type !== "application/pdf" || f.size > 2 * 1024 * 1024) {
      file.value = ""; err.textContent = "Attach your resume as a PDF under 2 MB."; return;
    }
    const reader = new FileReader();
    reader.onload = () => { data.value = reader.result; };
    reader.readAsDataURL(f);
  });
  form.addEventListener("reset", () => setTimeout(() => { data.value = ""; apply(); }));
  document.querySelectorAll("[data-pick]").forEach((a) => a.addEventListener("click", () => {
    const radio = form.querySelector(`input[name=audience][value="${a.dataset.pick}"]`);
    radio.checked = true; apply();
    setTimeout(() => radio.focus({ preventScroll: true }), 400);
  }));
  apply();
}
