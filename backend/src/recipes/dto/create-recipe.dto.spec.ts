import { ValidationPipe } from "@nestjs/common";
import type { ArgumentMetadata } from "@nestjs/common";

import { CreateRecipeDto } from "./create-recipe.dto";
import { UpdateRecipeDto } from "./update-recipe.dto";

const pipe = new ValidationPipe({
  whitelist: true,
  transform: true,
  forbidUnknownValues: true,
  forbidNonWhitelisted: true,
});

const asBody = (metatype: ArgumentMetadata["metatype"]): ArgumentMetadata => ({
  type: "body",
  metatype,
});

const validRecipe = {
  title: "Midnight miso noodles",
  servings: 2,
  cookTimeMinutes: 20,
  ingredients: [
    { amount: 400, unit: "g", name: "cooked udon" },
    { amount: 2, unit: null, name: "eggs" },
    { amount: null, unit: null, name: "salt to taste" },
  ],
  steps: ["Crisp the tofu.", "Toss & top."],
};

async function create(body: Record<string, unknown>): Promise<CreateRecipeDto> {
  return pipe.transform(body, asBody(CreateRecipeDto)) as Promise<CreateRecipeDto>;
}

async function update(body: Record<string, unknown>): Promise<UpdateRecipeDto> {
  return pipe.transform(body, asBody(UpdateRecipeDto)) as Promise<UpdateRecipeDto>;
}

describe("CreateRecipeDto", () => {
  it("accepts a JSON body", async () => {
    const dto = await create(validRecipe);
    expect(dto.ingredients).toEqual(validRecipe.ingredients);
    expect(dto.steps).toEqual(validRecipe.steps);
  });

  it("accepts multipart fields sent as JSON strings", async () => {
    const dto = await create({
      title: "Midnight miso noodles",
      servings: "2",
      cookTimeMinutes: "20",
      tags: '["vegetarian","quick"]',
      ingredients: JSON.stringify(validRecipe.ingredients),
      steps: JSON.stringify(validRecipe.steps),
      calories: "480",
    });
    expect(dto).toMatchObject({
      servings: 2,
      cookTimeMinutes: 20,
      calories: 480,
      tags: ["vegetarian", "quick"],
      ingredients: validRecipe.ingredients,
      steps: validRecipe.steps,
    });
  });

  it("accepts any unit and trims names, units and steps", async () => {
    const dto = await create({
      ...validRecipe,
      ingredients: [
        { amount: 1, unit: " heaped tablespoon ", name: " sugar " },
        { amount: 2, unit: "  ", name: "eggs" },
      ],
      steps: ["  Mix.  "],
    });
    expect(dto.ingredients).toEqual([
      { amount: 1, unit: "heaped tablespoon", name: "sugar" },
      { amount: 2, unit: null, name: "eggs" },
    ]);
    expect(dto.steps).toEqual(["Mix."]);
  });

  it.each([
    ["no ingredients", { ingredients: [] }],
    ["no steps", { steps: [] }],
    ["ingredients that are not JSON", { ingredients: "200 g flour" }],
    ["steps that are not JSON", { steps: "Mix everything" }],
    ["an ingredient without a name", { ingredients: [{ amount: 2, unit: "g" }] }],
    ["an ingredient with an empty name", { ingredients: [{ amount: 2, unit: "g", name: "  " }] }],
    ["a text amount", { ingredients: [{ amount: "2", unit: "g", name: "flour" }] }],
    ["a zero amount", { ingredients: [{ amount: 0, unit: "g", name: "flour" }] }],
    ["a negative amount", { ingredients: [{ amount: -1, unit: "g", name: "flour" }] }],
    ["a unit over 20 characters", { ingredients: [{ amount: 1, unit: "x".repeat(21), name: "flour" }] }],
    ["a number as unit", { ingredients: [{ amount: 1, unit: 5, name: "flour" }] }],
    ["an unknown ingredient field", { ingredients: [{ amount: 1, unit: "g", name: "flour", note: "sifted" }] }],
    ["an ingredient that is not an object", { ingredients: ["200 g flour"] }],
    ["an empty step", { steps: ["Mix.", "  "] }],
    ["a step that is not text", { steps: [1] }],
    ["the old text fields", { ingredientsText: "200 g flour" }],
  ])("rejects %s", async (_case, override) => {
    await expect(create({ ...validRecipe, ...override })).rejects.toThrow();
  });
});

describe("UpdateRecipeDto", () => {
  it("accepts a partial update", async () => {
    await expect(update({ title: "New title" })).resolves.toEqual({ title: "New title" });
  });

  it("still validates lists that are sent", async () => {
    await expect(update({ ingredients: [] })).rejects.toThrow();
    await expect(update({ steps: [""] })).rejects.toThrow();
  });

  it("does not accept media in an update", async () => {
    await expect(update({ media: "file" })).rejects.toThrow();
  });
});
