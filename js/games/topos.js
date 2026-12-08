// Topos: golpea al topo que sale con la respuesta.
import { confetti, css, h, sfx, stage } from "./common.js";

export default {
  id: "topos",
  mode: "choice",
  mount(root, { options, choose }) {
    const st = stage("topos", "¡Golpea al topo con la respuesta!");
    const field = h("div", { class: "field" });
    options.forEach((opt, i) => {
      const mole = h(
        "button",
        {
          type: "button",
          class: "mole",
          "data-option": i,
          "aria-label": opt.label,
          onclick: () => {
            const out = choose(i);
            if (out.status === "correct") {
              mole.classList.add("bonked", "happy");
              sfx.ok();
              confetti(st);
            } else if (out.status === "saved") {
              mole.classList.add("bonked");
            } else if (out.status !== "invalid") {
              sfx.bad();
              mole.classList.add("hide");
              mole.disabled = true;
            }
          },
        },
        h("span", { class: "mole-face" }, h("i", { class: "eye" }), h("i", { class: "eye" }), h("i", { class: "nose" })),
        h("span", { class: "sign" }, opt.label),
      );
      css(mole, { "--delay": `${(i * 0.45) % 1.8}s` });
      field.append(h("div", { class: "hole" }, mole));
    });
    st.append(field);
    root.append(st);
  },
};
