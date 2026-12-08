// Cofre: escribe la combinación (la respuesta) para abrir el cofre del tesoro.
import { confetti, h, keypad, play, sfx, stage } from "./common.js";

export default {
  id: "cofre",
  mode: "input",
  mount(root, { kind, submit }) {
    const st = stage("cofre", "Escribe la clave para abrir el cofre");
    const light = h("span", { class: "lock-light" });
    const chest = h(
      "div",
      { class: "chest" },
      h("span", { class: "lid" }),
      h("span", { class: "coins" }, h("i"), h("i"), h("i"), h("i"), h("i")),
      h("span", { class: "box" }, h("span", { class: "lock" }, light)),
    );
    const kp = keypad({
      kind,
      onSubmit: (value) => {
        const out = submit(value);
        if (out.status === "correct") {
          kp.disable();
          light.classList.add("green");
          setTimeout(() => {
            chest.classList.add("open");
            sfx.ok();
            confetti(st);
          }, 250);
        } else if (out.status === "saved") {
          kp.disable();
          light.classList.add("green");
        } else if (out.status === "invalid") {
          play(kp.display, "shake");
        } else {
          light.classList.add("red");
          setTimeout(() => light.classList.remove("red"), 700);
          play(chest, "shake");
          sfx.bad();
          kp.clear();
        }
      },
    });
    kp.display.classList.add("code");
    st.append(h("div", { class: "vault" }, chest, h("div", { class: "console" }, kp.display, kp.pad)));
    root.append(st);
    return { disable: () => kp.disable() };
  },
};
