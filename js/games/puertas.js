// Puertas: abre la puerta que esconde el tesoro.
import { confetti, css, h, sfx, stage } from "./common.js";

export default {
  id: "puertas",
  mode: "choice",
  mount(root, { options, choose }) {
    const st = stage("puertas", "¡Abre la puerta del tesoro!");
    const hall = h("div", { class: "hall" });
    options.forEach((opt, i) => {
      const inside = h("span", { class: "inside" });
      const door = h(
        "button",
        {
          type: "button",
          class: "door",
          "data-option": i,
          "aria-label": opt.label,
          onclick: () => {
            const out = choose(i);
            if (out.status === "correct") {
              inside.classList.add("treasure");
              door.classList.add("open");
              sfx.ok();
              confetti(st);
            } else if (out.status === "saved") {
              door.classList.add("chosen");
            } else if (out.status !== "invalid") {
              inside.classList.add("empty");
              door.classList.add("open", "nope");
              sfx.bad();
              door.disabled = true;
            }
          },
        },
        inside,
        h("span", { class: "leaf" }, h("span", { class: "plaque" }, opt.label), h("i", { class: "knob" })),
      );
      css(door, { "--hue": `${(i * 57) % 360}` });
      hall.append(door);
    });
    st.append(hall);
    root.append(st);
  },
};
