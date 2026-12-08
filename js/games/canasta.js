// Canasta: arrastra (o toca) la fruta correcta hasta la canasta.
import { confetti, css, draggable, h, sfx, stage } from "./common.js";

const FRUITS = ["apple", "orange", "pear", "plum", "lemon", "grape"];

export default {
  id: "canasta",
  mode: "choice",
  mount(root, { options, choose }) {
    const st = stage("canasta", "¡Lleva la fruta correcta a la canasta!");
    const basket = h("div", { class: "basket" }, h("span", { class: "basket-front" }));
    const tree = h("div", { class: "tree" });
    options.forEach((opt, i) => {
      const fruit = h(
        "button",
        { type: "button", class: `fruit ${FRUITS[i % FRUITS.length]}`, "data-option": i, "aria-label": opt.label },
        h("span", { class: "label" }, opt.label),
      );
      css(fruit, { "--i": i });
      draggable(fruit, basket, () => {
        if (fruit.disabled) return;
        const out = choose(i);
        if (out.status === "correct") {
          fruit.classList.add("in-basket");
          basket.classList.add("happy");
          sfx.ok();
          confetti(st);
        } else if (out.status === "saved") {
          fruit.classList.add("in-basket");
        } else if (out.status !== "invalid") {
          fruit.classList.add("bounce-back");
          sfx.bad();
          fruit.disabled = true;
        }
      });
      tree.append(fruit);
    });
    st.append(h("div", { class: "orchard" }, tree, basket));
    root.append(st);
  },
};
