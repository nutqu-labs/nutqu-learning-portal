// Carrera: pasa el auto por el carril con la respuesta.
import { confetti, css, h, sfx, stage } from "./common.js";

export default {
  id: "carrera",
  mode: "choice",
  mount(root, { options, choose }) {
    const st = stage("carrera", "¡Lleva el auto por el carril correcto!");
    const car = h("div", { class: "car" }, h("i", { class: "wheel a" }), h("i", { class: "wheel b" }));
    const road = h("div", { class: "road" });
    css(road, { "--n": options.length });
    css(car, { "--lane": (options.length - 1) / 2 });
    options.forEach((opt, i) => {
      const gate = h(
        "button",
        {
          type: "button",
          class: "gate",
          "data-option": i,
          "aria-label": opt.label,
          onclick: () => {
            const out = choose(i);
            css(car, { "--lane": i });
            car.classList.remove("drive", "crash");
            void car.offsetWidth;
            sfx.whoosh();
            if (out.status === "correct") {
              car.classList.add("drive");
              gate.classList.add("pass");
              setTimeout(() => {
                sfx.ok();
                confetti(st);
              }, 500);
            } else if (out.status === "saved") {
              car.classList.add("drive");
            } else if (out.status !== "invalid") {
              car.classList.add("crash");
              gate.classList.add("blocked");
              sfx.bad();
              gate.disabled = true;
            }
          },
        },
        h("span", { class: "plate" }, opt.label),
      );
      css(gate, { "--i": i });
      road.append(gate);
    });
    road.append(car);
    st.append(road);
    root.append(st);
  },
};
