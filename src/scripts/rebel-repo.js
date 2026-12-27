// rebel-repo.js: switches the Rebel REPO form between "Student" and
// "Business": labels, the role or project-type list and the hint text.
// The "I'm a student" and "I'm a business" buttons pick the option too.
const form = document.querySelector("[data-repo-form]");
if (form) {
  const hints = {
    student: "What would you like to build or learn? Any experience you want to mention?",
    client: "What does your business do, and what would you like built? Any deadline we should know about?",
  };
  const apply = () => {
    const who = form.querySelector("input[name=audience]:checked").value;
    form.querySelectorAll("[data-for-student]").forEach((el) => { el.hidden = who !== "student"; if ("disabled" in el) el.disabled = who !== "student"; });
    form.querySelectorAll("[data-for-client]").forEach((el) => { el.hidden = who !== "client"; if ("disabled" in el) el.disabled = who !== "client"; });
    form.querySelector("[data-role]").value = "";
    form.querySelector("[data-msg]").placeholder = hints[who];
  };
  form.addEventListener("change", (e) => { if (e.target.name === "audience") apply(); });
  form.addEventListener("reset", () => setTimeout(apply));
  document.querySelectorAll("[data-pick]").forEach((a) => a.addEventListener("click", () => {
    const radio = form.querySelector(`input[name=audience][value="${a.dataset.pick}"]`);
    radio.checked = true; apply();
    setTimeout(() => radio.focus({ preventScroll: true }), 400);
  }));
  apply();
}
