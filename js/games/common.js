// Piezas comunes de los juegos: elementos, sonidos, confeti y teclado.
// Los juegos no corrigen nada: llaman a choose(i) o submit(texto) y animan el resultado.

/** Elemento HTML. Los textos van siempre como texto. */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** Elemento SVG dibujado por el propio portal (no viene del paquete). */
export function s(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c) el.append(c);
  return el;
}

/** Variable CSS por código (la CSP no permite estilos en línea, pero sí el CSSOM). */
export function css(el, vars) {
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  return el;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Repite una animación CSS aunque ya se haya usado. */
export function play(el, cls, ms = 600) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}

// --- Sonido (WebAudio, sin archivos) -------------------------------------------------

let audio = null;
export function soundOn() {
  return localStorage.getItem("nutqu.sound") !== "off";
}
export function toggleSound() {
  localStorage.setItem("nutqu.sound", soundOn() ? "off" : "on");
  return soundOn();
}

function tone(freq, start, length, type = "sine", volume = 0.15) {
  audio ??= new AudioContext();
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, audio.currentTime + start);
  g.gain.setValueAtTime(volume, audio.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + start + length);
  o.connect(g).connect(audio.destination);
  o.start(audio.currentTime + start);
  o.stop(audio.currentTime + start + length);
}

export const sfx = {
  ok() {
    if (!soundOn()) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.25, "triangle"));
  },
  bad() {
    if (!soundOn()) return;
    tone(220, 0, 0.25, "sawtooth", 0.08);
    tone(180, 0.12, 0.3, "sawtooth", 0.08);
  },
  pop() {
    if (!soundOn()) return;
    tone(880, 0, 0.08, "square", 0.06);
  },
  tap() {
    if (!soundOn()) return;
    tone(660, 0, 0.05, "sine", 0.05);
  },
  whoosh() {
    if (!soundOn()) return;
    for (let i = 0; i < 8; i++) tone(200 + i * 90, i * 0.04, 0.08, "sine", 0.05);
  },
};

// --- Confeti ------------------------------------------------------------------------

const CONFETTI = ["#ff5252", "#ffd740", "#69f0ae", "#40c4ff", "#e040fb", "#ffab40"];

export function confetti(stage, count = 40) {
  const layer = h("div", { class: "confetti", "aria-hidden": "true" });
  for (let i = 0; i < count; i++) {
    const p = h("i");
    css(p, {
      "--x": `${Math.random() * 100}%`,
      "--dx": `${(Math.random() - 0.5) * 160}px`,
      "--r": `${Math.random() * 720 - 360}deg`,
      "--d": `${0.9 + Math.random() * 0.9}s`,
      "--delay": `${Math.random() * 0.2}s`,
      "--c": CONFETTI[i % CONFETTI.length],
    });
    layer.append(p);
  }
  stage.append(layer);
  setTimeout(() => layer.remove(), 2200);
}

// --- Teclado en pantalla ------------------------------------------------------------

/**
 * Teclado grande para escribir la respuesta. `extra` agrega la coma o la barra
 * según el tipo de respuesta. Llama a onSubmit(texto) y devuelve {clear, disable, display}.
 */
export function keypad({ kind, onSubmit, display: shown }) {
  let value = "";
  const display = shown ?? h("div", { class: "kp-display", "aria-live": "polite" });
  const render = () => {
    display.textContent = value || " ";
    display.classList.toggle("empty", !value);
  };
  const press = (key) => {
    if (pad.classList.contains("off")) return;
    sfx.tap();
    if (key === "⌫") value = value.slice(0, -1);
    else if (key === "✔") {
      if (value) onSubmit(value);
      return;
    } else if (value.length < 9) value += key;
    render();
  };
  const keys = ["7", "8", "9", "4", "5", "6", "1", "2", "3"];
  const extra = kind === "fraction" ? "/" : kind === "decimal" ? "," : null;
  const bottom = [extra ?? "", "0", "⌫"];
  const pad = h(
    "div",
    { class: "keypad" },
    [...keys, ...bottom].map((k) =>
      k === ""
        ? h("span")
        : h("button", { type: "button", class: "key", "data-key": k, onclick: () => press(k) }, k),
    ),
    h("button", { type: "button", class: "key go", "data-key": "✔", onclick: () => press("✔") }, "Listo ✔"),
  );
  // También con el teclado físico.
  const onKey = (ev) => {
    if (!document.body.contains(pad)) return document.removeEventListener("keydown", onKey);
    if (/^[0-9]$/.test(ev.key)) press(ev.key);
    else if (ev.key === "Backspace") press("⌫");
    else if (ev.key === "Enter") press("✔");
    else if (extra && (ev.key === extra || (extra === "," && ev.key === "."))) press(extra);
  };
  document.addEventListener("keydown", onKey);
  render();
  return {
    pad,
    display,
    clear() {
      value = "";
      render();
    },
    disable(off = true) {
      pad.classList.toggle("off", off);
    },
  };
}

/** Escenario estándar de un juego: título corto y lienzo. */
export function stage(id, hint) {
  return h("div", { class: `game game-${id}` }, h("p", { class: "game-hint" }, hint));
}

/**
 * Hace arrastrable un elemento hasta `target`. Tocarlo (sin arrastrar) también cuenta
 * como soltarlo en el destino. onDrop() devuelve true si el elemento debe quedarse.
 */
export function draggable(el, target, onDrop) {
  let start = null;
  let dragged = false;
  el.addEventListener("pointerdown", (ev) => {
    start = { x: ev.clientX, y: ev.clientY };
    dragged = false;
    el.setPointerCapture(ev.pointerId);
    el.classList.add("dragging");
  });
  el.addEventListener("pointermove", (ev) => {
    if (!start) return;
    const dx = ev.clientX - start.x;
    const dy = ev.clientY - start.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) dragged = true;
    css(el, { "--dx": `${dx}px`, "--dy": `${dy}px` });
  });
  el.addEventListener("pointerup", (ev) => {
    if (!start) return;
    start = null;
    el.classList.remove("dragging");
    css(el, { "--dx": "0px", "--dy": "0px" });
    if (!dragged) return; // fue un toque: lo maneja el click
    const box = target.getBoundingClientRect();
    const inside =
      ev.clientX >= box.left && ev.clientX <= box.right && ev.clientY >= box.top && ev.clientY <= box.bottom;
    el.dataset.suppress = "1";
    if (inside) onDrop();
  });
  el.addEventListener("click", () => {
    if (el.dataset.suppress) {
      delete el.dataset.suppress;
      return;
    }
    onDrop();
  });
}
