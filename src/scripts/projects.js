// projects.js: filters project cards and fills the shared native dialog.
// Edit project content in src/content/projects/ (or the CMS at /admin/); keep data-* hooks in sync
// with projects.astro when changing the markup.

const cards = [...document.querySelectorAll(".project[data-project]")];
const tabs = [...document.querySelectorAll("[data-project-filters] button")];
const dialog = document.querySelector("#project-details");

function filterProjects(status) {
  tabs.forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.status === status)));
  cards.forEach((card) => { card.hidden = status !== "All" && card.dataset.status !== status; });
}

tabs.forEach((tab) => tab.addEventListener("click", () => filterProjects(tab.dataset.status)));
document.querySelector("[data-recruiting]")?.addEventListener("click", () => filterProjects("Recruiting"));

if (dialog) {
  function setLink(selector, url, name, label) {
    const link = dialog.querySelector(selector);
    link.hidden = !url;
    link.textContent = label;
    const context = document.createElement("span");
    context.className = "sr-only";
    context.textContent = ` for ${name}`;
    link.append(context);
    link.removeAttribute("href");
    link.removeAttribute("target");
    link.removeAttribute("rel");
    if (!url) return;
    link.setAttribute("href", url);
    if (/^https?:\/\//i.test(url)) {
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener");
      context.append(" (opens in a new tab)");
    }
  }

  function openProject(card) {
    // Astro escapes the JSON attribute; textContent keeps data out of HTML.
    const project = JSON.parse(card.dataset.project);
    dialog.querySelector("#project-name").textContent = project.name;
    const status = dialog.querySelector("[data-detail-status]");
    status.textContent = project.status;
    status.dataset.s = project.status;
    const lead = dialog.querySelector("[data-detail-lead]");
    lead.hidden = !project.lead;
    lead.textContent = project.lead ? `Lead: ${project.lead}` : "";
    dialog.querySelector("[data-detail-stack]").textContent = project.stack.join(", ");
    dialog.querySelector("[data-detail-text]").textContent = project.text;
    dialog.querySelector("[data-detail-needs]").textContent = project.needs;
    setLink("[data-detail-demo]", project.demo, project.name, "Demo");
    setLink("[data-detail-repo]", project.repo, project.name, "Repo");
    dialog.showModal();
  }

  cards.forEach((card) => card.querySelector("[data-details]").addEventListener("click", () => openProject(card)));
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  // Escape closes native dialogs automatically. Only clicks outside the
  // dialog bounds count as backdrop clicks, including on touch screens.
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });

  // Match against known cards rather than treating the hash as a selector.
  let id = "";
  try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { /* Ignore malformed hashes. */ }
  const linkedCard = cards.find((card) => card.id === id);
  if (linkedCard) {
    linkedCard.scrollIntoView({ behavior: "instant", block: "center" });
    linkedCard.querySelector("[data-details]").focus({ preventScroll: true });
    openProject(linkedCard);
  }
}
