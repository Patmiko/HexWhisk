import type {
  Difficulty,
  MediaType,
  Recipe,
  RecipeIngredient,
  RecipeMedia,
  RecipeTag,
} from "@prisma/client";

import { creatorSelect, toCreator } from "../common/creator";
import type { CreatorResponse, CreatorSource } from "../common/creator";

const NO_USER = "";

/** Relations every recipe response needs. `viewerId` adds the viewer's like/save state. */
export function recipeInclude(viewerId?: string) {
  const viewer = viewerId ?? NO_USER;
  return {
    author: { select: creatorSelect },
    ingredients: { orderBy: { position: "asc" } },
    media: { orderBy: { position: "asc" } },
    _count: { select: { likes: true, comments: true } },
    likes: { where: { userId: viewer }, select: { userId: true } },
    savedBy: { where: { userId: viewer }, select: { userId: true } },
  } as const;
}

export interface RecipeRecord extends Recipe {
  author: CreatorSource;
  ingredients: RecipeIngredient[];
  media: RecipeMedia[];
  _count: { likes: number; comments: number };
  likes: { userId: string }[];
  savedBy: { userId: string }[];
}

export interface IngredientResponse {
  amount: number | null;
  unit: string | null;
  name: string;
}

export interface NutritionResponse {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}

export interface MediaResponse {
  id: string;
  type: MediaType;
  url: string;
  thumbnailUrl: string | null;
}

/** Matches the Swift `Recipe` model, plus the viewer's `isLiked` / `isSaved`. */
export interface RecipeResponse {
  id: string;
  title: string;
  creator: CreatorResponse;
  photoUrl: string | null;
  media: MediaResponse[];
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

/** The image for recipe cards: the first photo, or the thumbnail of the first video that has one. */
export function coverUrl(media: RecipeMedia[]): string | null {
  for (const item of media) {
    const url = item.type === "image" ? item.url : item.thumbnailUrl;
    if (url !== null) {
      return url;
    }
  }
  return null;
}

export function toRecipeResponse(recipe: RecipeRecord): RecipeResponse {
  return {
    id: recipe.id,
    title: recipe.title,
    creator: toCreator(recipe.author),
    photoUrl: coverUrl(recipe.media),
    media: recipe.media.map((item) => ({
      id: item.id,
      type: item.type,
      url: item.url,
      thumbnailUrl: item.thumbnailUrl,
    })),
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
