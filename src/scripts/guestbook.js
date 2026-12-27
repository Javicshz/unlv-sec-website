// guestbook.js: the picture and character counter for the guestbook
// (components/Guestbook.astro). Sending is done by forms.js.
//
// Pictures are shrunk in the browser to at most 1200 px on the longest
// side and saved as JPEG, then put in the hidden "image" field as a
// data: URL. The server checks the type and the 1.5 MB limit again.

const MAX_SIDE = 1200;                 // pixels
const MAX_INPUT = 8 * 1024 * 1024;     // file the visitor picks: 8 MB
const MAX_OUTPUT = 1.5 * 1024 * 1024;  // after shrinking: 1.5 MB (server limit)

const form = document.querySelector("[data-guestbook]");
if (form) {
  const $ = (s) => form.querySelector(s);
  const file = $("[data-gb-file]"), hidden = $("[data-gb-image]"), name = $("[data-gb-filename]");
  // The preview <img> is made here, not in the page, so there is never an
  // empty image on the page before a picture is picked.
  const preview = Object.assign(document.createElement("img"), { className: "gb-preview", alt: "Preview of your picture" });
  const previewRow = $("[data-gb-preview-row]"), remove = $("[data-gb-remove]");
  const msg = $("[data-gb-count]"), counter = $("[data-gb-counter]"), status = $(".gb-status");

  const count = () => (counter.textContent = `// ${msg.value.length} / 500 characters`);
  msg.addEventListener("input", count);

  const clearPicture = () => {
    hidden.value = ""; file.value = ""; name.textContent = "null";
    previewRow.hidden = true; remove.hidden = true; preview.remove(); preview.removeAttribute("src");
  };
  const say = (text, bad = false) => { status.textContent = text; status.classList.toggle("bad", bad); };

  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    if (!f) return clearPicture();
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { clearPicture(); return say("Pictures must be JPEG, PNG or WebP.", true); }
    if (f.size > MAX_INPUT) { clearPicture(); return say("That picture is over 8 MB. Pick a smaller one.", true); }
    try {
      const bitmap = await createImageBitmap(f);
      const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      if (dataUrl.length * 0.75 > MAX_OUTPUT) { clearPicture(); return say("That picture is still too large after shrinking. Try another.", true); }
      hidden.value = dataUrl;
      name.textContent = JSON.stringify(f.name.slice(0, 40));
      preview.src = dataUrl;
      previewRow.append(preview);
      previewRow.hidden = false; remove.hidden = false;
      say("");
    } catch {
      clearPicture(); say("Could not read that picture. Try a different file.", true);
    }
  });
  remove.addEventListener("click", () => { clearPicture(); file.focus(); });
  // forms.js resets the form after a successful send.
  form.addEventListener("reset", () => setTimeout(() => { clearPicture(); count(); }));
}
