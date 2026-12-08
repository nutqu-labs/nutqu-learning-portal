import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

import { checkChoice, checkInput, choiceOptions, formatAnswer, parseNumber } from "../js/check.js";

const FIXTURES = new URL("./fixtures/packages/", import.meta.url);
const packages = readdirSync(FIXTURES, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => JSON.parse(readFileSync(new URL(`${d.name}/v1.json`, FIXTURES), "utf8")));
const items = packages.flatMap((p) => p.units.flatMap((u) => u.sections.flatMap((s) => s.items)));

const int = (value) => ({ kind: "integer", value });
const item = (answer, distractors = []) => ({ seed: 1, answer, distractors });

test("hay ítems de ejemplo de todos los tipos", () => {
  const kinds = new Set(items.map((i) => i.answer.kind));
  assert.deepEqual([...kinds].sort(), ["decimal", "fraction", "integer", "text"]);
  assert.ok(items.some((i) => i.response === "choice"));
  assert.ok(items.some((i) => i.figure?.kind === "svg"));
  assert.ok(items.some((i) => i.figure?.kind === "table"));
});

test("en cada ítem de ejemplo la respuesta es correcta y cada distractor da su mensaje", () => {
  for (const it of items) {
    assert.equal(checkInput(it, formatAnswer(it.answer)).status, "correct", it.id);
    for (const d of it.distractors) {
      const outcome = checkInput(it, formatAnswer(d.value));
      assert.notEqual(outcome.status, "correct", `${it.id}: ${formatAnswer(d.value)}`);
      if (outcome.status === "wrong") assert.equal(outcome.feedback, d.feedback, it.id);
    }
  }
});

test("opción múltiple: todas las opciones, una sola correcta y orden fijo por semilla", () => {
  for (const it of items.filter((i) => i.response === "choice")) {
    const options = choiceOptions(it);
    assert.equal(options.length, it.distractors.length + 1);
    assert.equal(options.filter((o) => o.correct).length, 1);
    assert.deepEqual(choiceOptions(it), options, "misma semilla, mismo orden");
    const right = options.findIndex((o) => o.correct);
    assert.equal(checkChoice(options, right).status, "correct");
    const wrong = options.findIndex((o) => !o.correct);
    assert.equal(checkChoice(options, wrong).feedback, options[wrong].feedback);
  }
});

test("enteros: acepta espacios de miles y rechaza lo que no es número", () => {
  const it = item(int(482315));
  assert.equal(checkInput(it, "482 315").status, "correct");
  assert.equal(checkInput(it, " 482315 ").status, "correct");
  assert.equal(checkInput(it, "482316").status, "wrong");
  assert.equal(checkInput(it, "abc").status, "invalid");
  assert.equal(checkInput(it, "  ").status, "invalid");
});

test("decimales: coma o punto, y ceros de más", () => {
  const it = item({ kind: "decimal", value: "3.5" });
  for (const ok of ["3,5", "3.5", "3,50", "03,5"]) assert.equal(checkInput(it, ok).status, "correct", ok);
  assert.equal(checkInput(it, "3,05").status, "wrong");
  assert.equal(checkInput(it, "35").status, "wrong");
});

test("fracciones: equivalente sin simplificar pide simplificar", () => {
  const it = item({ kind: "fraction", numerator: 3, denominator: 4, simplified: true });
  assert.equal(checkInput(it, "3/4").status, "correct");
  assert.equal(checkInput(it, "3 / 4").status, "correct");
  assert.equal(checkInput(it, "6/8").status, "simplify");
  assert.equal(checkInput(it, "0,75").status, "correct");
  assert.equal(checkInput(it, "4/3").status, "wrong");
  assert.equal(checkInput(it, "3/0").status, "invalid");
  const free = item({ kind: "fraction", numerator: 6, denominator: 8, simplified: false });
  assert.equal(checkInput(free, "3/4").status, "correct");
});

test("texto: mayúsculas, espacios y formas aceptadas", () => {
  const it = item({ kind: "text", value: "decimoquinto", accepted: ["15.º", "décimo quinto"] });
  for (const ok of ["Decimoquinto", " DECIMOQUINTO ", "15.º", "décimo   quinto"]) {
    assert.equal(checkInput(it, ok).status, "correct", ok);
  }
  assert.equal(checkInput(it, "decimocuarto").status, "wrong");
});

test("un distractor reconocido devuelve su mensaje; uno desconocido, ninguno", () => {
  const it = item(int(45), [{ value: int(35), error: "olvida-llevar", feedback: "¿Llevaste 1?" }]);
  assert.deepEqual(checkInput(it, "35"), { status: "wrong", feedback: "¿Llevaste 1?", error: "olvida-llevar" });
  assert.deepEqual(checkInput(it, "99"), { status: "wrong", feedback: null, error: null });
});

test("parseNumber es exacto", () => {
  assert.deepEqual(parseNumber("0,1"), { n: 1n, d: 10n });
  assert.equal(parseNumber("1,2,3"), null);
});
