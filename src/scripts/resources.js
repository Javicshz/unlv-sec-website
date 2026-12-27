// resources.js: combines type, topic and text filters for the resource hub.
// Edit content in src/content/resources/ (or the CMS at /admin/); keep data-* hooks in sync with
// resources.astro when changing the controls or cards.

const hub = document.querySelector("[data-resource-hub]");

if (hub) {
  const tabs = [...hub.querySelectorAll("[data-resource-types] button")];
  const topic = hub.querySelector("[data-resource-topic]");
  const search = hub.querySelector("[data-resource-search]");
  const groups = [...hub.querySelectorAll(".res-group")];
  // Cache searchable text once, including titles, notes, authors and topics.
  const cards = [...hub.querySelectorAll(".res-card")].map((card) => ({
    card,
    text: card.textContent.replace(/\s+/g, " ").toLowerCase(),
  }));
  let type = "all";

  function filterResources() {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let matches = 0;
    for (const { card, text } of cards) {
      const visible = (type === "all" || card.dataset.type === type)
        && (topic.value === "all" || card.dataset.topic === topic.value)
        && words.every((word) => text.includes(word));
      card.hidden = !visible;
      if (visible) matches++;
    }
    groups.forEach((group) => { group.hidden = !group.querySelector(".res-card:not([hidden])"); });
    hub.querySelector("[data-resource-empty]").hidden = matches !== 0;
    hub.querySelector("[data-resource-count]").textContent = `${matches} resource${matches === 1 ? "" : "s"} found.`;
  }

  tabs.forEach((tab) => tab.addEventListener("click", () => {
    type = tab.dataset.type;
    tabs.forEach((button) => button.setAttribute("aria-pressed", String(button === tab)));
    filterResources();
  }));
  topic.addEventListener("change", filterResources);
  // Links like /resources/?topic=AI%20and%20data pre-select a topic.
  const wanted = new URLSearchParams(location.search).get("topic");
  if (wanted && [...topic.options].some((o) => o.value === wanted)) topic.value = wanted;
  search.addEventListener("input", filterResources);
  filterResources();
}
