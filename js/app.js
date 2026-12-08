// Portal de práctica: lee los paquetes publicados (JSON del contrato 1.0) y los muestra.
import { checkChoice, checkInput, choiceOptions, formatAnswer } from "./check.js";
import { renderMarkdown } from "./markdown.js";
import { answeredItems, buildResult, exportResults, loadResults, saveResult } from "./results.js";

const DEMO = new URLSearchParams(location.search).has("demo");
const BASE = DEMO ? "tests/fixtures/" : "";
const app = document.getElementById("app");

const SECTION_NAMES = {
  explanation: "Aprendemos",
  "guided-example": "Ejemplo guiado",
  practice: "Práctica",
  quiz: "Mini-evaluación",
};
const CHEERS = ["¡Muy bien!", "¡Excelente!", "¡Correcto!", "¡Así se hace!"];

// --- Ayudas de DOM ------------------------------------------------------------------

/** Crea un elemento. Los textos van siempre como texto, nunca como HTML. */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

/** Markdown limitado ya escapado por renderMarkdown. */
function md(text, cls = "md") {
  const el = h("div", { class: cls });
  el.innerHTML = renderMarkdown(text);
  return el;
}

function show(...nodes) {
  app.replaceChildren(...nodes.filter((n) => n !== null && n !== undefined));
  window.scrollTo(0, 0);
}

async function getJson(path) {
  const res = await fetch(BASE + path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
}

// --- Figuras ------------------------------------------------------------------------

function figure(fig) {
  if (!fig) return null;
  if (fig.kind === "svg") {
    // Siempre como imagen (D-016): el SVG no se inserta en la página.
    const src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(fig.svg);
    const width = Number(fig.svg.match(/\bwidth="(\d+(?:\.\d+)?)"/)?.[1]) || null;
    // Un poco más grande que su tamaño original; el CSS lo limita al ancho de la pantalla.
    return h("figure", { class: "figure" }, h("img", { src, alt: fig.alt, width: width && Math.round(width * 1.5) }));
  }
  if (fig.kind === "table") {
    return h(
      "figure",
      { class: "figure" },
      h(
        "table",
        {},
        fig.caption ? h("caption", {}, fig.caption) : null,
        h("thead", {}, h("tr", {}, fig.headers.map((c) => h("th", { scope: "col" }, c)))),
        h("tbody", {}, fig.rows.map((r) => h("tr", {}, r.map((c) => h("td", {}, c))))),
      ),
    );
  }
  return null;
}

// --- Pantallas ----------------------------------------------------------------------

async function home() {
  let index;
  try {
    index = await getJson("packages/index.json");
  } catch {
    show(h("p", { class: "empty" }, "Todavía no hay material publicado."));
    return;
  }
  const aliases = [...new Set(index.packages.map((p) => p.learner_alias))].sort();
  show(
    h("h1", {}, "¿Quién va a practicar?"),
    h(
      "div",
      { class: "grid" },
      aliases.map((alias) => h("a", { class: "card big", href: `#/a/${alias}` }, alias)),
    ),
    aliases.length ? null : h("p", { class: "empty" }, "Todavía no hay material publicado."),
  );
}

async function learner(alias) {
  const index = await getJson("packages/index.json");
  const mine = index.packages.filter((p) => p.learner_alias === alias);
  const cards = await Promise.all(
    mine.map(async (entry) => {
      const pkg = await getJson(entry.path);
      const total = pkg.units.flatMap((u) => u.sections.flatMap((s) => s.items)).length;
      const done = answeredItems(pkg).size;
      const status = done === 0 ? "Nuevo" : done >= total ? "Terminado ✓" : `${done} de ${total}`;
      return h(
        "a",
        { class: "card", href: `#/p/${entry.id}/${entry.version}` },
        h("strong", {}, entry.title),
        h("span", { class: "muted" }, entry.kind === "assessment" ? "Prueba" : "Práctica"),
        h("span", { class: "badge" }, status),
      );
    }),
  );
  show(
    h("a", { class: "back", href: "#/" }, "← Cambiar de niño"),
    h("h1", {}, `Hola, ${alias} 👋`),
    h("p", {}, "Elige qué quieres practicar:"),
    h("div", { class: "grid" }, cards),
    downloadBox(alias),
  );
}

function downloadBox(alias) {
  const mine = loadResults().filter((r) => r.learner_alias === alias);
  if (!mine.length) return null;
  return h(
    "div",
    { class: "box" },
    h("p", {}, `Hay ${mine.length} respuesta(s) guardadas en este dispositivo.`),
    h("button", { class: "secondary", onclick: () => download(alias, mine) }, "Descargar resultados"),
  );
}

function download(alias, results) {
  const blob = new Blob([exportResults(results)], { type: "application/json" });
  const a = h("a", {
    href: URL.createObjectURL(blob),
    download: `resultados-${alias}-${new Date().toISOString().slice(0, 10)}.json`,
  });
  document.body.append(a);
  a.click();
  a.remove();
}

// --- Práctica -----------------------------------------------------------------------

/** Pasos de un paquete: textos de sección, ítems y repasos de fin de sección. */
function steps(pkg) {
  const out = [];
  for (const unit of pkg.units) {
    for (const section of unit.sections) {
      if (section.body) out.push({ type: "text", unit, section });
      for (const item of section.items) out.push({ type: "item", unit, section, item });
      if (section.items.length && section.rules.explanation === "after-section") {
        out.push({ type: "review", unit, section });
      }
    }
  }
  out.push({ type: "end" });
  return out;
}

async function practice(id, version, start = 0) {
  const pkg = await getJson(`packages/${id}/v${version}.json`);
  const all = steps(pkg);
  const total = all.filter((s) => s.type === "item").length;
  const session = { pkg, answers: new Map() };
  let index = Math.min(Math.max(0, start), all.length - 1);
  const next = () => {
    index += 1;
    render();
  };
  const render = () => {
    const step = all[index];
    const done = all.slice(0, index).filter((s) => s.type === "item").length;
    const fill = h("div");
    fill.style.width = `${total ? (100 * done) / total : 100}%`; // CSSOM: permitido por la CSP
    const bar = h(
      "div",
      { class: "progress", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": total, "aria-valuenow": done },
      fill,
    );
    const top = h(
      "header",
      { class: "top" },
      h("a", { class: "back", href: `#/a/${pkg.learner_alias}` }, "← Salir"),
      h("span", { class: "title" }, pkg.title),
      bar,
    );
    if (step.type === "text") show(top, textStep(step, next));
    else if (step.type === "item") show(top, itemStep(step, session, next));
    else if (step.type === "review") show(top, reviewStep(step, session, next));
    else show(top, endStep(session, total));
  };
  render();
}

function sectionTitle(section) {
  return h("h2", { class: `section ${section.kind}` }, SECTION_NAMES[section.kind] ?? section.kind);
}

function textStep({ section }, next) {
  return h(
    "main",
    {},
    sectionTitle(section),
    md(section.body, "md lesson"),
    h("button", { onclick: next, autofocus: true }, "Continuar →"),
  );
}

function itemStep({ section, item }, session, next) {
  const rules = section.rules;
  const silent = rules.explanation === "after-section"; // mini-evaluación: no se corrige al momento
  const state = { attempts: 0, first: null, finished: false, hints: 0 };
  const message = h("div", { class: "message", role: "status", "aria-live": "polite" });
  const after = h("div", { class: "after" });
  const hintBox = h("div", { class: "hints" });

  const say = (text, kind) => {
    message.className = `message ${kind ?? ""}`;
    message.textContent = text ?? "";
  };

  const finish = (correct, response) => {
    state.finished = true;
    const result = buildResult({
      pkg: session.pkg,
      item,
      section: section.kind,
      correct: correct && state.attempts === 1,
      attempts: state.attempts,
      response: state.first ?? response,
    });
    saveResult(result);
    session.answers.set(item.id, { correct, response: state.first ?? response, result });
    for (const el of answerArea.querySelectorAll("input, button")) el.disabled = true;
    if (silent) {
      say("Respuesta guardada ✓", "neutral");
    } else if (!correct) {
      after.append(h("p", { class: "answer" }, "La respuesta es ", h("strong", {}, formatAnswer(item.answer)), "."));
      if (item.explanation) after.append(md(item.explanation, "md solution"));
    } else if (rules.explanation === "always" && item.explanation && !solutionShown) {
      after.append(md(item.explanation, "md solution"));
    }
    after.append(h("button", { onclick: next, class: "next" }, "Siguiente →"));
    after.querySelector("button.next").focus();
  };

  const handle = (outcome, response) => {
    if (outcome.status === "invalid") {
      say(outcome.feedback, "warn");
      return;
    }
    state.attempts += 1;
    if (state.first === null) state.first = response;
    if (outcome.status === "correct") {
      if (!silent) say(CHEERS[state.attempts % CHEERS.length], "ok");
      finish(true, response);
      return;
    }
    const left = rules.max_attempts - state.attempts;
    if (silent) {
      finish(false, response);
      return;
    }
    let text = outcome.status === "simplify" ? outcome.feedback : "Todavía no.";
    if (outcome.status === "wrong" && rules.feedback && outcome.feedback) text = outcome.feedback;
    if (left > 0) say(`${text} ${left === 1 ? "Te queda un intento." : `Te quedan ${left} intentos.`}`, "bad");
    else {
      say(text, "bad");
      finish(false, response);
    }
  };

  let answerArea;
  if (item.response === "choice") {
    const options = choiceOptions(item);
    answerArea = h(
      "div",
      { class: "choices" },
      options.map((opt, i) =>
        h(
          "button",
          {
            class: "choice",
            onclick: (ev) => {
              if (state.finished) return;
              const outcome = checkChoice(options, i);
              if (outcome.status === "wrong" && !silent) ev.currentTarget.disabled = true;
              handle(outcome, opt.label);
            },
          },
          opt.label,
        ),
      ),
    );
  } else {
    const input = h("input", {
      type: "text",
      inputmode: item.answer.kind === "text" ? "text" : "decimal",
      autocomplete: "off",
      "aria-label": "Tu respuesta",
      placeholder: item.answer.kind === "fraction" ? "Ej.: 3/4" : "Tu respuesta",
    });
    const submit = (ev) => {
      ev.preventDefault();
      if (state.finished) return;
      handle(checkInput(item, input.value), input.value.trim());
      if (!state.finished) input.select();
    };
    answerArea = h("form", { class: "answer-form", onsubmit: submit }, input, h("button", { type: "submit" }, "Comprobar"));
    setTimeout(() => input.focus(), 0);
  }

  const tools = h("div", { class: "tools" });
  if (rules.hints && item.hints?.length) {
    const hintButton = h(
      "button",
      {
        class: "secondary",
        onclick: () => {
          hintBox.append(h("p", { class: "hint" }, `💡 ${item.hints[state.hints]}`));
          state.hints += 1;
          if (state.hints >= item.hints.length) hintButton.disabled = true;
        },
      },
      "💡 Pista",
    );
    tools.append(hintButton);
  }
  let solutionShown = false;
  if (rules.explanation === "always" && item.explanation) {
    const solution = h(
      "button",
      {
        class: "secondary",
        onclick: () => {
          solutionShown = true;
          after.prepend(md(item.explanation, "md solution"));
          solution.disabled = true;
        },
      },
      "Ver cómo se resuelve",
    );
    tools.append(solution);
  }

  return h(
    "main",
    { "data-item": item.id },
    sectionTitle(section),
    // Se muestra el enunciado; el ejercicio simbólico solo si no hay enunciado
    // (en los problemas verbales revelaría la operación).
    md(item.stem ?? item.exercise, "md stem"),
    figure(item.figure),
    answerArea,
    message,
    tools,
    hintBox,
    after,
  );
}

function reviewStep({ section }, session, next) {
  const rows = section.items.map((item) => {
    const got = session.answers.get(item.id);
    return h(
      "li",
      { class: got?.correct ? "ok" : "bad" },
      md(item.stem ?? item.exercise, "md"),
      h(
        "p",
        {},
        got?.correct ? "✓ " : "✗ ",
        "Respondiste ",
        h("strong", {}, got?.response ?? "—"),
        got?.correct ? "" : [". La respuesta es ", h("strong", {}, formatAnswer(item.answer))],
      ),
      got?.correct || !item.explanation ? null : md(item.explanation, "md solution"),
    );
  });
  const right = section.items.filter((i) => session.answers.get(i.id)?.correct).length;
  return h(
    "main",
    {},
    sectionTitle(section),
    h("p", { class: "score" }, `Acertaste ${right} de ${section.items.length}.`),
    h("ol", { class: "review" }, rows),
    h("button", { onclick: next }, "Continuar →"),
  );
}

function endStep(session, total) {
  const firstTry = [...session.answers.values()].filter((a) => a.result.correct).length;
  const alias = session.pkg.learner_alias;
  return h(
    "main",
    { class: "end" },
    h("h1", {}, "¡Terminaste! 🎉"),
    h("p", { class: "score" }, `Acertaste ${firstTry} de ${total} al primer intento.`),
    h("a", { class: "button", href: `#/a/${alias}` }, "Volver a mis prácticas"),
  );
}

// --- Rutas --------------------------------------------------------------------------

async function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  try {
    if (parts[0] === "a" && parts[1]) await learner(decodeURIComponent(parts[1]));
    else if (parts[0] === "p" && parts[1] && parts[2]) {
      await practice(parts[1], parts[2], Number(parts[3] ?? 0) || 0);
    }
    else await home();
  } catch (err) {
    show(h("p", { class: "empty" }, "No se pudo cargar el material."), h("a", { href: "#/" }, "Volver"));
    console.error(err);
  }
}

if (DEMO) document.body.classList.add("demo");
window.addEventListener("hashchange", route);
route();
