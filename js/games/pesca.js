// Pesca: atrapa el pez que tiene la respuesta.
import { confetti, css, h, s, sfx, stage } from "./common.js";

const COLORS = ["#ff8a65", "#4fc3f7", "#ffd54f", "#81c784", "#ba68c8", "#f06292"];

function fishSvg(color) {
  return s(
    "svg",
    { viewBox: "0 0 120 60", class: "fish-svg", "aria-hidden": "true" },
    s("path", { d: "M100 30 L120 12 L120 48 Z", fill: color }),
    s("ellipse", { cx: 55, cy: 30, rx: 48, ry: 24, fill: color }),
    s("circle", { cx: 22, cy: 24, r: 5, fill: "#fff" }),
    s("circle", { cx: 21, cy: 24, r: 2.5, fill: "#263238" }),
  );
}

export default {
  id: "pesca",
  mode: "choice",
  mount(root, { options, choose }) {
    const st = stage("pesca", "¡Pesca el pez correcto!");
    const sea = h("div", { class: "sea" }, h("div", { class: "hook" }));
    options.forEach((opt, i) => {
      const fish = h(
        "button",
        {
          type: "button",
          class: `fish ${i % 2 ? "left" : "right"}`,
          "data-option": i,
          "aria-label": opt.label,
          onclick: () => {
            const out = choose(i);
            if (out.status === "correct") {
              fish.classList.add("caught");
              sfx.whoosh();
              sfx.ok();
              confetti(st);
            } else if (out.status === "saved") {
              fish.classList.add("chosen");
            } else if (out.status !== "invalid") {
              sfx.bad();
              fish.classList.add("escaped");
              fish.disabled = true;
            }
          },
        },
        fishSvg(COLORS[i % COLORS.length]),
        h("span", { class: "label" }, opt.label),
      );
      css(fish, { "--row": i, "--speed": `${7 + (i % 3) * 1.5}s`, "--delay": `${-i * 1.7}s` });
      sea.append(fish);
    });
    st.append(sea);
    root.append(st);
  },
};
