// Los 10 juegos. A cada ejercicio le toca uno según su semilla: siempre el mismo.
import canasta from "./canasta.js";
import carrera from "./carrera.js";
import cofre from "./cofre.js";
import cohete from "./cohete.js";
import globos from "./globos.js";
import monstruo from "./monstruo.js";
import penal from "./penal.js";
import pesca from "./pesca.js";
import puertas from "./puertas.js";
import topos from "./topos.js";

export const GAMES = [globos, pesca, topos, penal, canasta, monstruo, puertas, carrera, cohete, cofre];

/**
 * Juego para un ítem. Si el niño debe escribir un número, puede tocarle cualquiera
 * (los de elegir usan la respuesta y los distractores); si debe elegir o la respuesta
 * es texto, solo los de elegir.
 */
export function gameFor(item, salt = 0) {
  const typing = item.response === "input" && item.answer.kind !== "text";
  const pool = GAMES.filter((g) => g.mode === "choice" || typing);
  const n = Number(BigInt.asUintN(32, BigInt(item.seed) * 2654435761n + BigInt(salt)));
  return pool[n % pool.length];
}
