// Resultados de práctica (contrato: schemas/result.schema.json).
// Se guardan en el navegador y se descargan como JSON para `nutqu results import`.

const KEY = "nutqu.results";

/** Un resultado con el formato de `PracticeResult`. */
export function buildResult({ pkg, item, section, correct, attempts, response, answeredAt }) {
  return {
    learner_alias: pkg.learner_alias,
    package_id: pkg.id,
    package_version: pkg.version,
    item_id: item.id,
    skill_id: item.skill_id,
    section,
    correct,
    attempts,
    response: response ?? null,
    answered_at: (answeredAt ?? new Date()).toISOString(),
    source: "portal",
  };
}

export function loadResults(storage = globalThis.localStorage) {
  try {
    return JSON.parse(storage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveResult(result, storage = globalThis.localStorage) {
  const all = loadResults(storage);
  all.push(result);
  storage.setItem(KEY, JSON.stringify(all));
}

/** Archivo para descargar: {"results": [...]}, lo que lee `nutqu results import`. */
export function exportResults(results) {
  return JSON.stringify({ results }, null, 2);
}

/** Ítems ya respondidos de un paquete, para mostrar el avance. */
export function answeredItems(pkg, storage = globalThis.localStorage) {
  return new Set(
    loadResults(storage)
      .filter((r) => r.package_id === pkg.id && r.package_version === pkg.version)
      .map((r) => r.item_id),
  );
}
