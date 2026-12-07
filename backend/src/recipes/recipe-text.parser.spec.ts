import {
  parseAmount,
  parseIngredientLine,
  parseIngredients,
  parseSteps,
} from "./recipe-text.parser";

describe("recipe text parser", () => {
  describe("parseAmount", () => {
    it.each([
      ["2", 2],
      ["1.5", 1.5],
      ["1,5", 1.5],
      ["1/2", 0.5],
      ["1 1/2", 1.5],
    ])("parses %s", (text, expected) => {
      expect(parseAmount(text)).toBeCloseTo(expected);
    });

    it("returns null for a zero denominator", () => {
      expect(parseAmount("1/0")).toBeNull();
    });
  });

  describe("parseIngredientLine", () => {
    it.each([
      ["200 g flour", { amount: 200, unit: "g", name: "flour" }],
      ["200g flour", { amount: 200, unit: "g", name: "flour" }],
      ["1.5 kg potatoes", { amount: 1500, unit: "g", name: "potatoes" }],
      ["60 ml noodle water", { amount: 60, unit: "ml", name: "noodle water" }],
      ["0.5 l milk", { amount: 500, unit: "ml", name: "milk" }],
      ["2 tablespoons white miso", { amount: 2, unit: "tbsp", name: "white miso" }],
      ["1/2 tsp. salt", { amount: 0.5, unit: "tsp", name: "salt" }],
      ["2 eggs", { amount: 2, unit: "piece", name: "eggs" }],
      ["3 cloves garlic", { amount: 3, unit: "piece", name: "cloves garlic" }],
      ["100 grams of sugar", { amount: 100, unit: "g", name: "sugar" }],
      ["- 2 spring onions", { amount: 2, unit: "piece", name: "spring onions" }],
    ])("parses %s", (line, expected) => {
      expect(parseIngredientLine(line)).toEqual(expected);
    });

    it("keeps lines without a number as a name with no amount", () => {
      expect(parseIngredientLine("salt to taste")).toEqual({
        name: "salt to taste",
        amount: null,
        unit: "piece",
      });
    });

    it("treats a bare number as a name", () => {
      expect(parseIngredientLine("42")).toEqual({
        name: "42",
        amount: null,
        unit: "piece",
      });
    });

    it("does not treat a unit word without an ingredient name as a unit", () => {
      expect(parseIngredientLine("2 g")).toEqual({
        name: "g",
        amount: 2,
        unit: "piece",
      });
    });
  });

  it("parses one ingredient per non-empty line", () => {
    const result = parseIngredients("400 g cooked udon\n\n  \r\n2 tbsp white miso\n");
    expect(result).toEqual([
      { amount: 400, unit: "g", name: "cooked udon" },
      { amount: 2, unit: "tbsp", name: "white miso" },
    ]);
  });

  it("parses steps and strips numbering and bullets", () => {
    const text = "1. Crisp the tofu.\nStep 2) Stir up the sauce.\n\n- Toss & top.\n3: Serve hot.";
    expect(parseSteps(text)).toEqual([
      "Crisp the tofu.",
      "Stir up the sauce.",
      "Toss & top.",
      "Serve hot.",
    ]);
  });
});
