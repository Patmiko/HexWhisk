import type { Prisma } from "@prisma/client";

import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";

import { assertCanModify } from "../auth/permissions";
import { MediaService } from "../media/media.service";
import { PrismaService } from "../prisma/prisma.service";
import type { UserMetadata } from "../user/dto/user-metadata";
import type { CreateRecipeDto } from "./dto/create-recipe.dto";
import type { RecipeQueryDto, RecipeSortOrder } from "./dto/recipe-query.dto";
import type { UpdateRecipeDto } from "./dto/update-recipe.dto";
import { parseIngredients, parseSteps } from "./recipe-text.parser";
import type { ParsedIngredient } from "./recipe-text.parser";
import { recipeInclude, toRecipeResponse } from "./recipe.mapper";
import type { RecipeResponse } from "./recipe.mapper";

export interface LikeState {
  isLiked: boolean;
  likeCount: number;
}

export interface SaveState {
  isSaved: boolean;
}

const ORDER_BY: Record<RecipeSortOrder, Prisma.RecipeOrderByWithRelationInput[]> = {
  mostLoved: [{ likes: { _count: "desc" } }, { createdAt: "desc" }],
  quickest: [{ cookTimeMinutes: "asc" }, { createdAt: "desc" }],
  newest: [{ createdAt: "desc" }],
};

@Injectable()
export class RecipesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  async create(
    dto: CreateRecipeDto,
    authorId: string,
    photo?: Express.Multer.File,
  ): Promise<RecipeResponse> {
    const ingredients = RecipesService.ingredientsFrom(dto.ingredientsText);
    const steps = RecipesService.stepsFrom(dto.preparationText);
    const photoUrl =
      photo === undefined ? null : await this.media.saveImage("recipes", photo);

    const recipe = await this.prisma.recipe.create({
      data: {
        title: dto.title,
        photoUrl,
        cookTimeMinutes: dto.cookTimeMinutes,
        difficulty: dto.difficulty ?? "easy",
        servings: dto.servings,
        tags: RecipesService.unique(dto.tags ?? []),
        steps,
        calories: dto.calories ?? 0,
        proteinGrams: dto.proteinGrams ?? 0,
        carbsGrams: dto.carbsGrams ?? 0,
        fatGrams: dto.fatGrams ?? 0,
        authorId,
        ingredients: { create: RecipesService.withPositions(ingredients) },
      },
      include: recipeInclude(authorId),
    });
    return toRecipeResponse(recipe);
  }

  async findAll(query: RecipeQueryDto, viewerId?: string): Promise<RecipeResponse[]> {
    const search = query.q ?? "";
    const contains = { contains: search, mode: "insensitive" as const };
    const where: Prisma.RecipeWhereInput = {
      ...(search.length > 0
        ? {
            OR: [
              { title: contains },
              { author: { name: contains } },
              { author: { handle: contains } },
              { ingredients: { some: { name: contains } } },
            ],
          }
        : {}),
      ...(query.tags !== undefined && query.tags.length > 0
        ? { tags: { hasEvery: query.tags } }
        : {}),
      ...(query.authorId === undefined ? {} : { authorId: query.authorId }),
    };

    const recipes = await this.prisma.recipe.findMany({
      where,
      orderBy: ORDER_BY[query.sort ?? "newest"],
      take: query.limit ?? 50,
      skip: query.offset ?? 0,
      include: recipeInclude(viewerId),
    });
    return recipes.map((recipe) => toRecipeResponse(recipe));
  }

  async findOne(id: string, viewerId?: string): Promise<RecipeResponse> {
    const recipe = await this.prisma.recipe.findUnique({
      where: { id },
      include: recipeInclude(viewerId),
    });
    if (recipe === null) {
      throw new NotFoundException(`Recipe ${id} not found`);
    }
    return toRecipeResponse(recipe);
  }

  async update(
    id: string,
    dto: UpdateRecipeDto,
    user: UserMetadata,
    photo?: Express.Multer.File,
  ): Promise<RecipeResponse> {
    const existing = await this.findOwnerOrFail(id);
    assertCanModify(user, existing.authorId, "recipes");

    const data: Prisma.RecipeUpdateInput = {
      title: dto.title,
      cookTimeMinutes: dto.cookTimeMinutes,
      difficulty: dto.difficulty,
      servings: dto.servings,
      tags: dto.tags === undefined ? undefined : RecipesService.unique(dto.tags),
      calories: dto.calories,
      proteinGrams: dto.proteinGrams,
      carbsGrams: dto.carbsGrams,
      fatGrams: dto.fatGrams,
    };
    if (dto.ingredientsText !== undefined) {
      const ingredients = RecipesService.ingredientsFrom(dto.ingredientsText);
      data.ingredients = {
        deleteMany: {},
        create: RecipesService.withPositions(ingredients),
      };
    }
    if (dto.preparationText !== undefined) {
      data.steps = RecipesService.stepsFrom(dto.preparationText);
    }
    if (photo !== undefined) {
      data.photoUrl = await this.media.saveImage("recipes", photo);
    }

    const recipe = await this.prisma.recipe.update({
      where: { id },
      data,
      include: recipeInclude(user.id),
    });
    if (photo !== undefined) {
      await this.media.deleteImage(existing.photoUrl);
    }
    return toRecipeResponse(recipe);
  }

  async remove(id: string, user: UserMetadata): Promise<void> {
    const existing = await this.findOwnerOrFail(id);
    assertCanModify(user, existing.authorId, "recipes");
    await this.prisma.recipe.delete({ where: { id } });
    await this.media.deleteImage(existing.photoUrl);
  }

  async like(recipeId: string, userId: string): Promise<LikeState> {
    await this.findOwnerOrFail(recipeId);
    await this.prisma.recipeLike.upsert({
      where: { userId_recipeId: { userId, recipeId } },
      create: { userId, recipeId },
      update: {},
    });
    return { isLiked: true, likeCount: await this.likeCount(recipeId) };
  }

  async unlike(recipeId: string, userId: string): Promise<LikeState> {
    await this.findOwnerOrFail(recipeId);
    await this.prisma.recipeLike.deleteMany({ where: { userId, recipeId } });
    return { isLiked: false, likeCount: await this.likeCount(recipeId) };
  }

  async save(recipeId: string, userId: string): Promise<SaveState> {
    await this.findOwnerOrFail(recipeId);
    await this.prisma.savedRecipe.upsert({
      where: { userId_recipeId: { userId, recipeId } },
      create: { userId, recipeId },
      update: {},
    });
    return { isSaved: true };
  }

  async unsave(recipeId: string, userId: string): Promise<SaveState> {
    await this.findOwnerOrFail(recipeId);
    await this.prisma.savedRecipe.deleteMany({ where: { userId, recipeId } });
    return { isSaved: false };
  }

  /** The user's saved recipes, most recently saved first. */
  async findSaved(userId: string): Promise<RecipeResponse[]> {
    const saved = await this.prisma.savedRecipe.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { recipe: { include: recipeInclude(userId) } },
    });
    return saved.map((entry) => toRecipeResponse(entry.recipe));
  }

  private async findOwnerOrFail(id: string) {
    const recipe = await this.prisma.recipe.findUnique({
      where: { id },
      select: { id: true, authorId: true, photoUrl: true },
    });
    if (recipe === null) {
      throw new NotFoundException(`Recipe ${id} not found`);
    }
    return recipe;
  }

  private async likeCount(recipeId: string): Promise<number> {
    return this.prisma.recipeLike.count({ where: { recipeId } });
  }

  private static ingredientsFrom(text: string): ParsedIngredient[] {
    const ingredients = parseIngredients(text);
    if (ingredients.length === 0) {
      throw new BadRequestException("Add at least one ingredient");
    }
    return ingredients;
  }

  private static stepsFrom(text: string): string[] {
    const steps = parseSteps(text);
    if (steps.length === 0) {
      throw new BadRequestException("Add at least one preparation step");
    }
    return steps;
  }

  private static withPositions(ingredients: ParsedIngredient[]) {
    return ingredients.map((ingredient, position) => ({ ...ingredient, position }));
  }

  private static unique<T>(values: T[]): T[] {
    return [...new Set(values)];
  }
}
