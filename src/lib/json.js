// json.js: safe JSON for <script type="application/json"> and JSON-LD.
// Escaping "<" stops any text containing "</script>" from breaking out
// of the script tag into the page.
export const safeJson = (value) => JSON.stringify(value).replace(/</g, "\\u003c");
