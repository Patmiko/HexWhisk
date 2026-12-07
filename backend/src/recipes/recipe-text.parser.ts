/**
 * Turns the free-text fields of the app's "Share recipe" form into structured data.
 *
 * Ingredients: one per line, e.g. "200 g flour", "1/2 tsp salt", "2 eggs", "salt to taste".
 * Mass is stored in grams and volume in millilitres, so the app can convert to imperial.
 * Steps: one per line; leading numbering like "1." or "Step 2)" is removed.
 */

export interface ParsedIngredient {
  name: string;
  /** `null` for lines without a number, like "salt to taste". */
  amount: number | null;
  /** Unit code the app understands: g, ml, tbsp, tsp or piece. */
  unit: string;
}

interface UnitMatch {
  unit: string;
  factor: number;
}

const UNIT_ALIASES: Record<string, UnitMatch> = {
  g: { unit: "g", factor: 1 },
  gr: { unit: "g", factor: 1 },
  gram: { unit: "g", factor: 1 },
  grams: { unit: "g", factor: 1 },
  kg: { unit: "g", factor: 1000 },
  kilogram: { unit: "g", factor: 1000 },
  kilograms: { unit: "g", factor: 1000 },
  ml: { unit: "ml", factor: 1 },
  milliliter: { unit: "ml", factor: 1 },
  milliliters: { unit: "ml", factor: 1 },
  millilitre: { unit: "ml", factor: 1 },
  millilitres: { unit: "ml", factor: 1 },
  l: { unit: "ml", factor: 1000 },
  liter: { unit: "ml", factor: 1000 },
  liters: { unit: "ml", factor: 1000 },
  litre: { unit: "ml", factor: 1000 },
  litres: { unit: "ml", factor: 1000 },
  tbsp: { unit: "tbsp", factor: 1 },
  tablespoon: { unit: "tbsp", factor: 1 },
  tablespoons: { unit: "tbsp", factor: 1 },
  tsp: { unit: "tsp", factor: 1 },
  teaspoon: { unit: "tsp", factor: 1 },
  teaspoons: { unit: "tsp", factor: 1 },
  piece: { unit: "piece", factor: 1 },
  pieces: { unit: "piece", factor: 1 },
  pc: { unit: "piece", factor: 1 },
  pcs: { unit: "piece", factor: 1 },
};

const LIST_MARKER = /^\s*(?:[-*•–]\s*)+/u;
const AMOUNT = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)\s*(.*)$/u;
const STEP_NUMBER = /^\s*(?:step\s*)?\d+\s*[.):-]\s*/iu;

function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/u)
    .map((line) => line.replace(LIST_MARKER, "").trim())
    .filter((line) => line.length > 0);
}

/** "1 1/2" → 1.5, "1/2" → 0.5, "1,5" → 1.5. Returns `null` for a zero denominator. */
export function parseAmount(text: string): number | null {
  const parts = text.trim().split(/\s+/u);
  let total = 0;
  for (const part of parts) {
    if (part.includes("/")) {
      const [numerator, denominator] = part.split("/").map(Number);
      if (denominator === 0) {
        return null;
      }
      total += numerator / denominator;
    } else {
      total += Number(part.replace(",", "."));
    }
  }
  return Number.isFinite(total) ? total : null;
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function parseIngredientLine(line: string): ParsedIngredient {
  const cleaned = line.replace(LIST_MARKER, "").trim();
  const amountMatch = AMOUNT.exec(cleaned);
  if (amountMatch === null) {
    return { name: cleaned, amount: null, unit: "piece" };
  }

  const amount = parseAmount(amountMatch[1]);
  const rest = amountMatch[2].trim();
  if (amount === null || rest.length === 0) {
    return { name: cleaned, amount: null, unit: "piece" };
  }

  const [firstWord, ...otherWords] = rest.split(/\s+/u);
  const unitMatch = UNIT_ALIASES[firstWord.toLowerCase().replace(/\.$/u, "")];
  if (unitMatch !== undefined && otherWords.length > 0) {
    const name = otherWords.join(" ").replace(/^of\s+/iu, "");
    return { name, amount: round(amount * unitMatch.factor), unit: unitMatch.unit };
  }

  // No known unit: a countable item like "2 eggs" or "3 cloves garlic".
  return { name: rest, amount: round(amount), unit: "piece" };
}

export function parseIngredients(text: string): ParsedIngredient[] {
  return splitLines(text).map((line) => parseIngredientLine(line));
}

export function parseSteps(text: string): string[] {
  return splitLines(text)
    .map((line) => line.replace(STEP_NUMBER, "").trim())
    .filter((line) => line.length > 0);
}
