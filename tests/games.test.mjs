import { test } from "node:test";
import assert from "node:assert/strict";
import { GAMES, gameFor } from "../js/games/index.js";
import { maskResult } from "../js/mask.js";

const base = { seed: 7, response: "choice", answer: { kind: "integer", value: 42 } };

test("hay 10 juegos con id único", () => {
  assert.equal(GAMES.length, 10);
  assert.equal(new Set(GAMES.map((g) => g.id)).size, 10);
});

test("un ítem de opción múltiple solo recibe juegos de elegir", () => {
  for (let seed = 0; seed < 200; seed++) {
    assert.equal(gameFor({ ...base, seed }).mode, "choice");
  }
});

test("un ítem numérico de escribir puede recibir cualquier juego", () => {
  const ids = new Set();
  for (let seed = 0; seed < 500; seed++) ids.add(gameFor({ ...base, seed, response: "input" }).id);
  assert.equal(ids.size, 10);
});

test("un ítem de texto para escribir no recibe teclado numérico", () => {
  const item = { ...base, response: "input", answer: { kind: "text", value: "rojo", accepted: [] } };
  for (let seed = 0; seed < 200; seed++) assert.equal(gameFor({ ...item, seed }).mode, "choice");
});

test("el juego es estable para el mismo ítem", () => {
  assert.equal(gameFor({ ...base, seed: 99 }).id, gameFor({ ...base, seed: 99 }).id);
});

test("maskResult tapa solo el resultado", () => {
  const md = "1. Suma **40 + 2**.\n2. Resultado: **42**.";
  assert.equal(maskResult(md, base.answer), "1. Suma **40 + 2**.\n2. Resultado: **?**.");
});

test("maskResult tapa fracciones equivalentes y decimales con coma", () => {
  const frac = { kind: "fraction", numerator: 3, denominator: 4, simplified: true };
  assert.equal(maskResult("Queda **3/4**.", frac), "Queda **?**.");
  const dec = { kind: "decimal", value: "2.5" };
  assert.equal(maskResult("Son **2,5** kg.", dec), "Son **?** kg.");
  assert.equal(maskResult(null, dec), null);
});
