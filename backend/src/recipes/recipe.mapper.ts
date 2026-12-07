import type { Difficulty, Recipe, RecipeIngredient, RecipeTag } from "@prisma/client";

import { creatorSelect, toCreator } from "../common/creator";
import type { CreatorResponse, CreatorSource } from "../common/creator";

/** Used in `where: { userId }` filters when nobody is signed in; matches no row. */
const NO_USER = "";

/** Relations every recipe response needs. `viewerId` adds the viewer's like/save state. */
export function recipeInclude(viewerId?: string) {
  const viewer = viewerId ?? NO_USER;
  return {
    author: { select: creatorSelect },
    ingredients: { orderBy: { position: "asc" } },
    _count: { select: { likes: true, comments: true } },
    likes: { where: { userId: viewer }, select: { userId: true } },
    savedBy: { where: { userId: viewer }, select: { userId: true } },
  } as const;
}

export interface RecipeRecord extends Recipe {
  author: CreatorSource;
  ingredients: RecipeIngredient[];
  _count: { likes: number; comments: number };
  likes: { userId: string }[];
  savedBy: { userId: string }[];
}

export interface IngredientResponse {
  amount: number | null;
  unit: string;
  name: string;
}

export interface NutritionResponse {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

/** Matches the Swift `Recipe` model, plus the viewer's `isLiked` / `isSaved`. */
export interface RecipeResponse {
  id: string;
  title: string;
  creator: CreatorResponse;
  photoUrl: string | null;
  cookTimeMinutes: number;
  difficulty: Difficulty;
  servings: number;
  tags: RecipeTag[];
  nutritionPerServing: NutritionResponse;
  ingredients: IngredientResponse[];
  steps: string[];
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  isSaved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function toRecipeResponse(recipe: RecipeRecord): RecipeResponse {
  return {
    id: recipe.id,
    title: recipe.title,
    creator: toCreator(recipe.author),
    photoUrl: recipe.photoUrl,
    cookTimeMinutes: recipe.cookTimeMinutes,
    difficulty: recipe.difficulty,
    servings: recipe.servings,
    tags: recipe.tags,
    nutritionPerServing: {
      calories: recipe.calories,
      proteinGrams: recipe.proteinGrams,
      carbsGrams: recipe.carbsGrams,
      fatGrams: recipe.fatGrams,
    },
    ingredients: recipe.ingredients.map((ingredient) => ({
      amount: ingredient.amount,
      unit: ingredient.unit,
      name: ingredient.name,
    })),
    steps: recipe.steps,
    likeCount: recipe._count.likes,
    commentCount: recipe._count.comments,
    isLiked: recipe.likes.length > 0,
    isSaved: recipe.savedBy.length > 0,
    createdAt: recipe.createdAt,
    updatedAt: recipe.updatedAt,
  };
}
