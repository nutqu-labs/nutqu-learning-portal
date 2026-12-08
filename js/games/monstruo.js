// Monstruo: dale de comer la galleta con la respuesta.
import { confetti, css, draggable, h, sfx, stage } from "./common.js";

export default {
  id: "monstruo",
  mode: "choice",
  mount(root, { options, choose }) {
    const st = stage("monstruo", "¡Dale al monstruo la galleta correcta!");
    const monster = h(
      "div",
      { class: "monster" },
      h("span", { class: "m-eye left" }, h("i")),
      h("span", { class: "m-eye right" }, h("i")),
      h("span", { class: "m-mouth" }),
    );
    const plate = h("div", { class: "plate" });
    options.forEach((opt, i) => {
      const cookie = h(
        "button",
        { type: "button", class: "cookie", "data-option": i, "aria-label": opt.label },
        h("span", { class: "label" }, opt.label),
      );
      css(cookie, { "--i": i });
      draggable(cookie, monster, () => {
        if (cookie.disabled) return;
        const out = choose(i);
        if (out.status === "correct") {
          cookie.classList.add("eaten");
          monster.classList.add("chomp");
          sfx.ok();
          confetti(st);
        } else if (out.status === "saved") {
          cookie.classList.add("eaten");
          monster.classList.add("chomp");
        } else if (out.status !== "invalid") {
          monster.classList.remove("yuck");
          void monster.offsetWidth;
          monster.classList.add("yuck");
          cookie.classList.add("spat");
          sfx.bad();
          cookie.disabled = true;
        }
      });
      plate.append(cookie);
    });
    st.append(h("div", { class: "kitchen" }, monster, plate));
    root.append(st);
  },
};
