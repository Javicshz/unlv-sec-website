// resources.js: enhances the stacked resource panels with tabs and cross-group search.
// Edit resources in src/content/resources/; keep the data-* hooks in resources.astro
// in sync when changing controls. Without this script every original panel stays visible.

const hub = document.querySelector("[data-resource-hub]");

if (hub) {
  const tablist = hub.querySelector("[data-resource-tabs]");
  const tabs = [...tablist.querySelectorAll("[role=tab]")];
  const panels = [...hub.querySelectorAll("[data-resource-panel]")];
  const searchForm = hub.querySelector("[data-resource-search-form]");
  const search = hub.querySelector("[data-resource-search]");
  const results = hub.querySelector("[data-resource-results]");
  const resultsList = hub.querySelector("[data-resource-results-list]");
  const resultsTitle = hub.querySelector("#resource-results-title");
  const empty = hub.querySelector("[data-resource-empty]");
  const count = hub.querySelector("[data-resource-count]");
  const mobile = window.matchMedia("(max-width: 1039px)");

  // Clone existing rows once: no HTML strings, and searching never alters source panels.
  const rows = [...hub.querySelectorAll("[data-resource-row]")].map((link) => {
    const row = link.closest("li").cloneNode(true);
    const group = link.closest("[data-resource-panel]");
    const text = `${link.textContent} ${link.dataset.topic} ${group.querySelector("h3").textContent}`
      .replace(/\s+/g, " ").toLowerCase();
    resultsList.append(row);
    return { row, text };
  });
  let selected = tabs.find((tab) => tab.dataset.type === location.hash.slice(1)) || tabs[0];

  function render() {
    const query = search.value.trim();
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const searching = words.length > 0;
    tabs.forEach((tab) => {
      tab.setAttribute("aria-selected", String(!searching && tab === selected));
      // Keep one stop in the tablist even when searching removes the selection.
      tab.tabIndex = tab === selected ? 0 : -1;
    });
    panels.forEach((panel) => {
      panel.hidden = searching || panel.id !== selected.dataset.type;
    });
    results.hidden = !searching;

    if (searching) {
      let matches = 0;
      for (const { row, text } of rows) {
        row.hidden = !words.every((word) => text.includes(word));
        if (!row.hidden) matches++;
      }
      resultsTitle.textContent = `Results for “${query}”`;
      empty.hidden = matches !== 0;
      count.textContent = `${matches} resource${matches === 1 ? "" : "s"} found.`;
    } else {
      const panel = panels.find((panel) => panel.id === selected.dataset.type);
      count.textContent = `${selected.textContent}: ${panel.querySelectorAll("[data-resource-row]").length} resources.`;
    }
  }

  function activate(tab) {
    selected = tab;
    search.value = "";
    const url = new URL(location.href);
    url.hash = tab.dataset.type;
    // Record the tab without scrolling the page to the panel's hash target.
    history.replaceState(null, "", url);
    render();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", (event) => {
      let next;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      activate(tabs[next]);
      tabs[next].focus();
    });
  });

  function setOrientation() {
    tablist.setAttribute("aria-orientation", mobile.matches ? "horizontal" : "vertical");
  }
  mobile.addEventListener("change", setOrientation);
  setOrientation();
  window.addEventListener("hashchange", () => {
    const tab = tabs.find((tab) => tab.dataset.type === location.hash.slice(1));
    if (tab) {
      selected = tab;
      search.value = "";
      render();
    }
  });

  // Links such as /resources/?topic=AI%20and%20data start a cross-group search.
  const topic = new URLSearchParams(location.search).get("topic");
  if (topic) search.value = topic;
  searchForm.hidden = false;
  search.addEventListener("input", render);
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    render();
  });
  render();
}
