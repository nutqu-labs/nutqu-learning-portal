// Cohete: escribe la respuesta en el panel y despega.
import { confetti, h, keypad, play, sfx, stage } from "./common.js";

export default {
  id: "cohete",
  mode: "input",
  mount(root, { kind, submit }) {
    const st = stage("cohete", "Escribe la respuesta para despegar 🚀");
    const flame = h("span", { class: "flame" });
    const rocket = h(
      "div",
      { class: "rocket" },
      h("span", { class: "nose" }),
      h("span", { class: "window" }),
      h("span", { class: "fin l" }),
      h("span", { class: "fin r" }),
      flame,
    );
    const count = h("div", { class: "countdown", "aria-hidden": "true" });
    const kp = keypad({
      kind,
      onSubmit: async (value) => {
        const out = submit(value);
        if (out.status === "correct") {
          kp.disable();
          for (const n of ["3", "2", "1"]) {
            count.textContent = n;
            play(count, "zoom", 400);
            sfx.tap();
            await new Promise((r) => setTimeout(r, 380));
          }
          count.textContent = "";
          rocket.classList.add("launch");
          sfx.whoosh();
          sfx.ok();
          confetti(st);
        } else if (out.status === "saved") {
          kp.disable();
          rocket.classList.add("launch");
        } else if (out.status === "invalid") {
          play(kp.display, "shake");
        } else {
          play(rocket, "sputter", 700);
          play(kp.display, "shake");
          sfx.bad();
          kp.clear();
        }
      },
    });
    kp.display.classList.add("panel");
    st.append(h("div", { class: "launchpad" }, h("div", { class: "space" }, count, rocket), h("div", { class: "console" }, kp.display, kp.pad)));
    root.append(st);
    return { disable: () => kp.disable() };
  },
};
