import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";

import { answeredItems, buildResult, exportResults, loadResults, saveResult } from "../js/results.js";

const pkg = JSON.parse(
  readFileSync(new URL("./fixtures/packages/demo-dos-suma-con-canje/v1.json", import.meta.url), "utf8"),
);
const section = pkg.units[0].sections.find((s) => s.items.length);
const item = section.items[0];

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
}

test("un resultado tiene exactamente los campos del contrato", () => {
  const schema = JSON.parse(readFileSync(new URL("../schemas/result.schema.json", import.meta.url), "utf8"));
  const result = buildResult({ pkg, item, section: section.kind, correct: true, attempts: 1, response: "45" });
  assert.deepEqual(Object.keys(result).sort(), Object.keys(schema.properties).sort());
  for (const key of schema.required) assert.ok(key in result, key);
  assert.match(result.answered_at, /Z$/, "fecha con zona horaria");
});

test("se guardan en el navegador y se exportan como {results: [...]}", () => {
  const storage = memoryStorage();
  const result = buildResult({ pkg, item, section: section.kind, correct: false, attempts: 2, response: "35" });
  saveResult(result, storage);
  assert.deepEqual(loadResults(storage), [result]);
  assert.deepEqual(answeredItems(pkg, storage), new Set([item.id]));
  assert.deepEqual(JSON.parse(exportResults([result])), { results: [result] });
  // Para la prueba de punta a punta con `nutqu results import`.
  if (process.env.NUTQU_RESULTS_OUT) writeFileSync(process.env.NUTQU_RESULTS_OUT, exportResults([result]));
});
