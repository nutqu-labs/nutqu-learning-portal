// Corrección de respuestas. El portal no calcula nada: compara lo que escribe o elige
// el niño con la respuesta y los distractores que vienen en el paquete (contrato 1.0).

/** Texto normalizado como en el generador: minúsculas y espacios simples. */
export function normalizeText(text) {
  return String(text).toLowerCase().trim().split(/\s+/).join(" ");
}

function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Número exacto como fracción {n, d} (BigInt), o null si no es un número. */
export function parseNumber(raw) {
  const text = String(raw).trim().replace(/\s+/g, " ");
  if (!text) return null;
  const fraction = text.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (fraction) {
    const d = BigInt(fraction[2]);
    if (d === 0n) return null;
    return { n: BigInt(fraction[1]), d, written: { n: BigInt(fraction[1]), d } };
  }
  // Miles con espacio (482 315) y decimales con coma o punto (3,75 o 3.75).
  const plain = text.replace(/(\d) (?=\d{3}\b)/g, "$1");
  const decimal = plain.match(/^(-?)(\d*)[.,]?(\d*)$/);
  if (!decimal || (decimal[2] === "" && decimal[3] === "")) return null;
  const [, sign, whole, frac] = decimal;
  const d = 10n ** BigInt(frac.length);
  const n = BigInt((whole || "0") + frac) * (sign ? -1n : 1n);
  return { n, d };
}

/** Valor exacto de una respuesta numérica del contrato. */
export function answerValue(answer) {
  switch (answer.kind) {
    case "integer":
      return { n: BigInt(answer.value), d: 1n };
    case "fraction":
      return { n: BigInt(answer.numerator), d: BigInt(answer.denominator) };
    case "decimal":
      return parseNumber(answer.value);
    default:
      return null;
  }
}

function sameValue(a, b) {
  return a !== null && b !== null && a.n * b.d === b.n * a.d;
}

/** Cómo ve el niño una respuesta (decimal con coma), igual que `format_answer`. */
export function formatAnswer(answer) {
  switch (answer.kind) {
    case "integer":
      return String(answer.value);
    case "fraction":
      return `${answer.numerator}/${answer.denominator}`;
    case "decimal":
      return answer.value.replace(".", ",");
    default:
      return answer.value;
  }
}

/** ¿Lo que escribió el niño es esta respuesta? */
export function matches(answer, raw) {
  if (answer.kind === "text") {
    const given = normalizeText(raw);
    return [answer.value, ...(answer.accepted ?? [])].some((v) => normalizeText(v) === given);
  }
  return sameValue(answerValue(answer), parseNumber(raw));
}

/**
 * Corrige una respuesta escrita.
 * Devuelve { status, feedback, error }:
 *  - "correct": está bien.
 *  - "simplify": vale lo mismo, pero el contrato pide la fracción simplificada.
 *  - "wrong": está mal; `feedback` es el mensaje del distractor, si coincide con uno.
 *  - "invalid": no se entiende (no cuenta como intento).
 */
export function checkInput(item, raw) {
  const answer = item.answer;
  if (!String(raw).trim()) return { status: "invalid", feedback: "Escribe tu respuesta." };
  if (answer.kind !== "text") {
    const given = parseNumber(raw);
    if (given === null) {
      const what = answer.kind === "fraction" ? "una fracción, por ejemplo 3/4" : "un número";
      return { status: "invalid", feedback: `Escribe ${what}.` };
    }
    if (sameValue(answerValue(answer), given)) {
      const written = given.written;
      if (answer.kind === "fraction" && answer.simplified && written && gcd(written.n, written.d) !== 1n) {
        return { status: "simplify", feedback: "¡Vale lo mismo! Ahora simplifícala." };
      }
      return { status: "correct" };
    }
  } else if (matches(answer, raw)) {
    return { status: "correct" };
  }
  const distractor = (item.distractors ?? []).find((d) => matches(d.value, raw));
  return { status: "wrong", feedback: distractor?.feedback ?? null, error: distractor?.error ?? null };
}

/** Corrige una opción elegida (índice dentro de `choiceOptions`). */
export function checkChoice(options, index) {
  const option = options[index];
  if (option.correct) return { status: "correct" };
  return { status: "wrong", feedback: option.feedback ?? null, error: option.error ?? null };
}

/** Generador pseudoaleatorio con semilla (mulberry32): el mismo ítem, el mismo orden. */
export function seededRandom(seed) {
  let a = Number(BigInt.asUintN(32, BigInt(seed)));
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Opciones de un ítem `choice`: respuesta y distractores, mezclados con la semilla del ítem. */
export function choiceOptions(item) {
  const options = [
    { label: formatAnswer(item.answer), correct: true },
    ...(item.distractors ?? []).map((d) => ({
      label: formatAnswer(d.value),
      correct: false,
      feedback: d.feedback,
      error: d.error,
    })),
  ];
  const random = seededRandom(item.seed);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}
