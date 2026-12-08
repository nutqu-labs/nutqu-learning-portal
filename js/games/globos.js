// Globos: revienta el globo que tiene la respuesta.
import { confetti, css, h, play, sfx, stage } from "./common.js";

const COLORS = ["#ef5350", "#42a5f5", "#66bb6a", "#ffca28", "#ab47bc", "#ff7043"];

export default {
  id: "globos",
  mode: "choice",
  mount(root, { options, choose }) {
    const st = stage("globos", "¡Revienta el globo correcto!");
    const sky = h("div", { class: "sky" });
    options.forEach((opt, i) => {
      const balloon = h(
        "button",
        {
          type: "button",
          class: "balloon",
          "data-option": i,
          "aria-label": opt.label,
          onclick: () => {
            const out = choose(i);
            if (out.status === "correct") {
              sfx.pop();
              balloon.classList.add("popped");
              confetti(st);
              sfx.ok();
            } else if (out.status === "saved") {
              balloon.classList.add("chosen");
            } else if (out.status !== "invalid") {
              sfx.bad();
              balloon.classList.add("deflated");
              balloon.disabled = true;
            }
          },
        },
        h("span", { class: "balloon-body" }, h("span", { class: "label" }, opt.label)),
        h("span", { class: "balloon-string" }),
      );
      css(balloon, { "--c": COLORS[i % COLORS.length], "--delay": `${(i * 0.37) % 1.3}s` });
      sky.append(balloon);
    });
    st.append(sky);
    root.append(st);
    play(sky, "rise", 900);
  },
};
