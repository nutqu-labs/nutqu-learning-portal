// Portal de práctica: lee los paquetes publicados (JSON del contrato 1.0) y los convierte
// en juegos. Nunca calcula respuestas y nunca le muestra la respuesta al niño.
import { checkChoice, checkInput, choiceOptions } from "./check.js";
import { confetti, h, sfx, soundOn, toggleSound } from "./games/common.js";
import { gameFor } from "./games/index.js";
import { renderMarkdown } from "./markdown.js";
import { maskResult } from "./mask.js";
import { answeredItems, buildResult, exportResults, loadResults, saveResult } from "./results.js";

const DEMO = new URLSearchParams(location.search).has("demo");
const BASE = DEMO ? "tests/fixtures/" : "";
const app = document.getElementById("app");

const SECTION_NAMES = {
  explanation: "Aprendemos",
  "guided-example": "Lo hacemos juntos",
  practice: "Practica",
  quiz: "Desafío final",
};
const CHEERS = ["¡Muy bien!", "¡Excelente!", "¡Lo lograste!", "¡Genial!", "¡Así se hace!"];
const RETRY = ["Casi… ¡inténtalo otra vez!", "¡Tú puedes! Prueba de nuevo.", "Mmm, revisa bien y vuelve a intentar."];
const AVATAR_COLORS = ["#ff7043", "#42a5f5", "#66bb6a", "#ab47bc", "#ffca28", "#26c6da"];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// --- Ayudas -------------------------------------------------------------------------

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

function stars(n, of = 3) {
  return h(
    "span",
    { class: "stars", "aria-label": `${n} de ${of} estrellas` },
    Array.from({ length: of }, (_, i) => h("i", { class: i < n ? "on" : "" })),
  );
}

function bestStars(pkg) {
  return Number(JSON.parse(localStorage.getItem("nutqu.stars") ?? "{}")[`${pkg.id}@${pkg.version}`] ?? 0);
}

function saveStars(pkg, n) {
  const all = JSON.parse(localStorage.getItem("nutqu.stars") ?? "{}");
  const key = `${pkg.id}@${pkg.version}`;
  all[key] = Math.max(Number(all[key] ?? 0), n);
  localStorage.setItem("nutqu.stars", JSON.stringify(all));
}

function soundButton() {
  const b = h("button", { type: "button", class: "icon-btn sound", "aria-label": "Sonido" });
  const paint = () => {
    b.classList.toggle("muted", !soundOn());
    b.title = soundOn() ? "Apagar sonido" : "Encender sonido";
  };
  b.addEventListener("click", () => {
    toggleSound();
    paint();
  });
  paint();
  return b;
}

/** Mascota que habla: los mensajes, pistas y ánimos salen de su globo. */
function mascot() {
  const bubble = h("div", { class: "bubble", role: "status", "aria-live": "polite" });
  const owl = h(
    "div",
    { class: "owl", "aria-hidden": "true" },
    h("span", { class: "ear l" }),
    h("span", { class: "ear r" }),
    h("span", { class: "eye l" }, h("i")),
    h("span", { class: "eye r" }, h("i")),
    h("span", { class: "beak" }),
    h("span", { class: "belly" }),
  );
  const el = h("div", { class: "mascot" }, owl, bubble);
  return {
    el,
    say(text, mood = "") {
      bubble.textContent = text ?? "";
      bubble.className = `bubble ${mood}`;
      owl.className = `owl ${mood}`;
    },
  };
}

// --- Figuras del paquete -------------------------------------------------------------

function figure(fig) {
  if (!fig) return null;
  if (fig.kind === "svg") {
    // Siempre como imagen (D-016): el SVG del paquete no se inserta en la página.
    const src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(fig.svg);
    const width = Number(fig.svg.match(/\bwidth="(\d+(?:\.\d+)?)"/)?.[1]) || null;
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
    h("header", { class: "hero" }, h("h1", {}, "¿Quién va a jugar hoy?"), soundButton()),
    h(
      "div",
      { class: "kids" },
      aliases.map((alias, i) => {
        const avatar = h("span", { class: "avatar" }, alias.slice(0, 1).toUpperCase());
        avatar.style.setProperty("--c", AVATAR_COLORS[i % AVATAR_COLORS.length]);
        return h("a", { class: "kid", href: `#/a/${alias}` }, avatar, h("span", { class: "kid-name" }, alias));
      }),
    ),
    aliases.length ? null : h("p", { class: "empty" }, "Todavía no hay material publicado."),
  );
}

async function learner(alias) {
  const index = await getJson("packages/index.json");
  const mine = index.packages.filter((p) => p.learner_alias === alias);
  const cards = await Promise.all(
    mine.map(async (entry, i) => {
      const pkg = await getJson(entry.path);
      const total = pkg.units.flatMap((u) => u.sections.flatMap((s) => s.items)).length;
      const done = answeredItems(pkg).size;
      const card = h(
        "a",
        { class: "world", href: `#/p/${entry.id}/${entry.version}` },
        h("span", { class: "world-badge" }, String(i + 1)),
        h("strong", {}, entry.title),
        stars(bestStars(pkg)),
        h("span", { class: "muted" }, done === 0 ? "¡Nuevo!" : done >= total ? "Completado" : `Vas en ${done} de ${total}`),
      );
      card.style.setProperty("--hue", String((i * 67 + 200) % 360));
      return card;
    }),
  );
  show(
    h("header", { class: "hero" }, h("a", { class: "back", href: "#/" }, "← Inicio"), soundButton()),
    h("h1", {}, `¡Hola, ${alias}!`),
    h("p", { class: "lead" }, "Elige un mundo para jugar:"),
    h("div", { class: "worlds" }, cards),
    downloadBox(alias),
  );
}

function downloadBox(alias) {
  const mine = loadResults().filter((r) => r.learner_alias === alias);
  if (!mine.length) return null;
  return h(
    "details",
    { class: "box" },
    h("summary", {}, "Para papá o mamá"),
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

/** Pasos de un paquete: textos de sección, ejercicios y repasos de fin de sección. */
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
    const path = h(
      "ol",
      { class: "path", "aria-label": `Ejercicio ${Math.min(done + 1, total)} de ${total}` },
      Array.from({ length: total }, (_, i) => h("li", { class: i < done ? "done" : i === done ? "now" : "" })),
    );
    const top = h(
      "header",
      { class: "top" },
      h("a", { class: "back", href: `#/a/${pkg.learner_alias}` }, "← Salir"),
      h("span", { class: "title" }, pkg.title),
      soundButton(),
      path,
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
  const guide = mascot();
  guide.say("¡Mira esto antes de jugar!");
  return h(
    "main",
    {},
    sectionTitle(section),
    guide.el,
    md(section.body, "md lesson"),
    h("button", { class: "big-btn", onclick: next, autofocus: true }, "¡A jugar! →"),
  );
}

function itemStep({ section, item }, session, next) {
  const rules = section.rules;
  const silent = rules.explanation === "after-section"; // desafío final: se corrige al terminar
  const state = { attempts: 0, first: null, finished: false, recovering: false, hints: 0, stepsShown: false };
  const guide = mascot();
  const after = h("div", { class: "after" });
  const solution = h("div", { class: "solution-box" });
  const options = choiceOptions(item);
  const game = gameFor(item);

  const record = (correct) => {
    const result = buildResult({
      pkg: session.pkg,
      item,
      section: section.kind,
      correct,
      attempts: state.attempts,
      response: state.first,
    });
    saveResult(result);
    session.answers.set(item.id, { correct, response: state.first, result });
  };

  const showSteps = () => {
    if (state.stepsShown || !item.explanation) return;
    state.stepsShown = true;
    // Los pasos sin el resultado: el niño lo completa.
    solution.append(
      h("p", { class: "solution-title" }, "Así se resuelve. Completa el resultado:"),
      md(maskResult(item.explanation, item.answer), "md solution"),
    );
  };

  const finish = () => {
    state.finished = true;
    after.append(h("button", { class: "big-btn next", onclick: next }, "Siguiente →"));
    setTimeout(() => after.querySelector("button")?.focus(), 50);
  };

  const handle = (outcome, response) => {
    if (state.finished) return { status: "done" };
    if (outcome.status === "invalid") {
      guide.say(outcome.feedback, "think");
      return outcome;
    }
    if (state.recovering) {
      if (outcome.status === "correct") {
        guide.say("¡Eso es! Ahora ya sabes cómo se hace.", "happy");
        finish();
      } else {
        guide.say("Sigue los pasos y completa el resultado.", "think");
      }
      return outcome;
    }
    state.attempts += 1;
    state.first ??= response;
    if (silent) {
      record(outcome.status === "correct" && state.attempts === 1);
      guide.say("¡Respuesta guardada! Lo vemos al final.");
      finish();
      return { status: "saved" };
    }
    if (outcome.status === "correct") {
      record(state.attempts === 1);
      guide.say(pick(CHEERS), "happy");
      finish();
      return outcome;
    }
    const message =
      outcome.status === "simplify"
        ? outcome.feedback
        : rules.feedback && outcome.feedback
          ? outcome.feedback
          : pick(RETRY);
    if (state.attempts < rules.max_attempts) {
      guide.say(message, "think");
      return outcome;
    }
    // Se acabaron los intentos: cuenta como error, pero no se le da la respuesta.
    record(false);
    state.recovering = true;
    showSteps();
    guide.say(item.explanation ? `${message} Mira los pasos y completa el resultado.` : `${message} Vuelve a intentarlo.`, "think");
    return outcome;
  };

  const ctx = {
    options,
    kind: item.answer.kind,
    choose: (i) => handle(checkChoice(options, i), options[i].label),
    submit: (raw) => handle(checkInput(item, raw), String(raw).trim()),
  };
  const playground = h("div", { class: "playground" });
  game.mount(playground, ctx);

  const tools = h("div", { class: "tools" });
  if (rules.hints && item.hints?.length) {
    const hintButton = h(
      "button",
      {
        type: "button",
        class: "secondary",
        onclick: () => {
          guide.say(`Pista: ${item.hints[state.hints]}`, "hint");
          state.hints += 1;
          if (state.hints >= item.hints.length) hintButton.disabled = true;
        },
      },
      "💡 Pista",
    );
    tools.append(hintButton);
  }
  if (rules.explanation === "always" && item.explanation) {
    const how = h(
      "button",
      {
        type: "button",
        class: "secondary",
        onclick: () => {
          showSteps();
          how.disabled = true;
        },
      },
      "¿Cómo se hace?",
    );
    tools.append(how);
  }
  guide.say(silent ? "¡Último desafío! Responde lo mejor que puedas." : "¡Tú puedes!");

  return h(
    "main",
    { "data-item": item.id, "data-game": game.id },
    sectionTitle(section),
    h(
      "div",
      { class: "question" },
      // El enunciado; el ejercicio simbólico solo si no hay enunciado
      // (en los problemas verbales revelaría la operación).
      md(item.stem ?? item.exercise, "md stem"),
      figure(item.figure),
    ),
    playground,
    guide.el,
    tools,
    solution,
    after,
  );
}

function reviewStep({ section }, session, next) {
  const right = section.items.filter((i) => session.answers.get(i.id)?.correct).length;
  const all = right === section.items.length;
  const rows = section.items.map((item) => {
    const got = session.answers.get(item.id);
    return h(
      "li",
      { class: got?.correct ? "ok" : "bad" },
      md(item.stem ?? item.exercise, "md"),
      h("p", {}, got?.correct ? "✓ ¡Correcto!" : "✗ Este lo repasamos:"),
      got?.correct || !item.explanation ? null : md(maskResult(item.explanation, item.answer), "md solution"),
    );
  });
  const guide = mascot();
  guide.say(
    all ? "¡Perfecto, todas bien!" : `Acertaste ${right} de ${section.items.length}. ¡Mira cómo se hacen las otras!`,
    all ? "happy" : "",
  );
  return h(
    "main",
    {},
    sectionTitle(section),
    guide.el,
    h("ol", { class: "review" }, rows),
    h("button", { class: "big-btn", onclick: next }, "Continuar →"),
  );
}

function endStep(session, total) {
  const firstTry = [...session.answers.values()].filter((a) => a.result.correct).length;
  const ratio = total ? firstTry / total : 0;
  const earned = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : ratio >= 0.4 ? 1 : 0;
  saveStars(session.pkg, earned);
  const main = h(
    "main",
    { class: "end" },
    h("h1", {}, earned === 3 ? "¡Increíble!" : "¡Terminaste!"),
    stars(earned),
    h("p", { class: "score" }, `Acertaste ${firstTry} de ${total} a la primera.`),
    h("a", { class: "big-btn", href: `#/a/${session.pkg.learner_alias}` }, "Volver a mis mundos"),
  );
  setTimeout(() => {
    confetti(main, 80);
    sfx.ok();
  }, 200);
  return main;
}

// --- Rutas --------------------------------------------------------------------------

async function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  try {
    if (parts[0] === "a" && parts[1]) await learner(decodeURIComponent(parts[1]));
    else if (parts[0] === "p" && parts[1] && parts[2]) {
      await practice(parts[1], parts[2], Number(parts[3] ?? 0) || 0);
    } else await home();
  } catch (err) {
    show(h("p", { class: "empty" }, "No se pudo cargar el material."), h("a", { href: "#/" }, "Volver"));
    console.error(err);
  }
}

if (DEMO) document.body.classList.add("demo");
window.addEventListener("hashchange", route);
route();
