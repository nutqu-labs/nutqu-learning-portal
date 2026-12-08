import assert from "node:assert/strict";
import { test } from "node:test";

import { renderMarkdown } from "../js/markdown.js";

test("negrita, cursiva y párrafos", () => {
  assert.equal(renderMarkdown("Es **26**.\n\nOtro *párrafo*."), "<p>Es <strong>26</strong>.</p><p>Otro <em>párrafo</em>.</p>");
});

test("saltos de línea dentro de un párrafo", () => {
  assert.equal(renderMarkdown("uno\ndos"), "<p>uno<br>dos</p>");
});

test("listas numeradas y con guiones", () => {
  assert.equal(renderMarkdown("1. a\n2. b"), "<ol><li>a</li><li>b</li></ol>");
  assert.equal(renderMarkdown("Mira:\n- a\n- **b**"), "<p>Mira:</p><ul><li>a</li><li><strong>b</strong></li></ul>");
});

test("el HTML del paquete se escapa siempre", () => {
  const out = renderMarkdown('<img src=x onerror="alert(1)"> **<b>x</b>**');
  assert.ok(!out.includes("<img"));
  assert.ok(!out.includes("<b>"));
  assert.ok(out.includes("&lt;img"));
});

test("los signos de multiplicar no se confunden con cursiva", () => {
  assert.equal(renderMarkdown("3 × 4 = **12**"), "<p>3 × 4 = <strong>12</strong></p>");
  assert.equal(renderMarkdown("2 * 3 * 4"), "<p>2 * 3 * 4</p>");
});
