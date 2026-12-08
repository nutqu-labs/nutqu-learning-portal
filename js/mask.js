// Tapa el resultado en la solución paso a paso: el niño ve cómo se resuelve,
// pero el resultado lo tiene que escribir él.
import { matches } from "./check.js";

export function maskResult(markdown, answer) {
  if (!markdown) return markdown;
  return String(markdown).replace(/\*\*(.+?)\*\*/g, (whole, inner) =>
    matches(answer, inner) ? "**?**" : whole,
  );
}
