// Penal: patea el balón a la esquina con la respuesta.
import { confetti, css, h, sfx, stage } from "./common.js";

export default {
  id: "penal",
  mode: "choice",
  mount(root, { options, choose }) {
    const st = stage("penal", "¡Patea al lugar correcto!");
    const goal = h("div", { class: "goal" });
    const keeper = h("div", { class: "keeper" }, h("i"));
    const ball = h("div", { class: "ball" });
    const pitch = h("div", { class: "pitch" }, goal, keeper, ball);
    const targets = options.map((opt, i) => {
      const t = h(
        "button",
        {
          type: "button",
          class: "target",
          "data-option": i,
          "aria-label": opt.label,
          onclick: () => {
            const out = choose(i);
            const box = t.getBoundingClientRect();
            const field = pitch.getBoundingClientRect();
            css(ball, {
              "--tx": `${box.left + box.width / 2 - field.left}px`,
              "--ty": `${box.top + box.height / 2 - field.top}px`,
            });
            ball.classList.remove("shot");
            void ball.offsetWidth;
            ball.classList.add("shot");
            sfx.whoosh();
            if (out.status === "correct") {
              keeper.classList.add("dive-wrong");
              setTimeout(() => {
                goal.classList.add("net");
                sfx.ok();
                confetti(st);
              }, 450);
            } else if (out.status === "saved") {
              t.classList.add("chosen");
            } else if (out.status !== "invalid") {
              css(keeper, { "--kx": `${box.left + box.width / 2 - field.left}px` });
              keeper.classList.add("block");
              setTimeout(() => keeper.classList.remove("block"), 900);
              sfx.bad();
              t.disabled = true;
            }
          },
        },
        opt.label,
      );
      css(t, { "--i": i, "--n": options.length });
      return t;
    });
    goal.append(...targets);
    st.append(pitch);
    root.append(st);
  },
};
