// Markdown limitado del contrato: **negrita**, *cursiva*, listas y párrafos.
// Todo el texto se escapa antes de dar formato: nunca se inserta HTML del paquete.

export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function inline(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, "$1<em>$2</em>");
}

/** Convierte el Markdown limitado en HTML seguro. */
export function renderMarkdown(source) {
  const blocks = String(source ?? "").trim().split(/\n\s*\n/);
  return blocks
    .filter((b) => b.trim())
    .map((block) => {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.every((l) => /^\d+\.\s/.test(l))) {
        return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+\.\s+/, ""))}</li>`).join("")}</ol>`;
      }
      const out = [];
      let list = [];
      const flush = () => {
        if (list.length) out.push(`<ul>${list.map((l) => `<li>${inline(l)}</li>`).join("")}</ul>`);
        list = [];
      };
      let paragraph = [];
      const flushParagraph = () => {
        if (paragraph.length) out.push(`<p>${paragraph.map(inline).join("<br>")}</p>`);
        paragraph = [];
      };
      for (const line of lines) {
        if (/^[-•]\s/.test(line)) {
          flushParagraph();
          list.push(line.replace(/^[-•]\s+/, ""));
        } else if (/^\d+\.\s/.test(line)) {
          flushParagraph();
          flush();
          out.push(`<ol start="${parseInt(line, 10)}"><li>${inline(line.replace(/^\d+\.\s+/, ""))}</li></ol>`);
        } else {
          flush();
          paragraph.push(line);
        }
      }
      flush();
      flushParagraph();
      return out.join("");
    })
    .join("");
}
