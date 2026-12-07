import type { Prisma } from "@prisma/client";

import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";

import { assertCanModify } from "../auth/permissions";
import { MAX_RECIPE_MEDIA } from "../common/image-upload";
import { MediaService } from "../media/media.service";
import { PrismaService } from "../prisma/prisma.service";
import type { UserMetadata } from "../user/dto/user-metadata";
import type { CreateRecipeDto } from "./dto/create-recipe.dto";
import type { IngredientInputDto } from "./dto/ingredient-input.dto";
import type { RecipeQueryDto, RecipeSortOrder } from "./dto/recipe-query.dto";
import type { UpdateRecipeDto } from "./dto/update-recipe.dto";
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

const TOO_MANY_MEDIA = `A recipe can have at most ${String(MAX_RECIPE_MEDIA)} photos or videos`;

@Injectable()
export class RecipesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  async create(
    dto: CreateRecipeDto,
    authorId: string,
    files: Express.Multer.File[] = [],
  ): Promise<RecipeResponse> {
    if (files.length > MAX_RECIPE_MEDIA) {
      throw new BadRequestException(TOO_MANY_MEDIA);
    }

    const stored = await this.media.saveAllMedia("recipes", files);
    try {
      const recipe = await this.prisma.recipe.create({
        data: {
          title: dto.title,
          cookTimeMinutes: dto.cookTimeMinutes,
          difficulty: dto.difficulty ?? "easy",
          servings: dto.servings,
          tags: RecipesService.unique(dto.tags ?? []),
          steps: dto.steps,
          calories: dto.calories ?? 0,
          proteinGrams: dto.proteinGrams ?? 0,
          carbsGrams: dto.carbsGrams ?? 0,
          fatGrams: dto.fatGrams ?? 0,
          authorId,
          ingredients: { create: RecipesService.ingredientRows(dto.ingredients) },
          media: {
            create: stored.map((item, position) => ({ type: item.type, url: item.url, position })),
          },
        },
        include: recipeInclude(authorId),
      });
      return toRecipeResponse(recipe);
    } catch (error) {
      await this.media.deleteFiles(stored.map((item) => item.url));
      throw error;
    }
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

  async update(id: string, dto: UpdateRecipeDto, user: UserMetadata): Promise<RecipeResponse> {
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
      steps: dto.steps,
    };
    if (dto.ingredients !== undefined) {
      data.ingredients = {
        deleteMany: {},
        create: RecipesService.ingredientRows(dto.ingredients),
      };
    }

    const recipe = await this.prisma.recipe.update({
      where: { id },
      data,
      include: recipeInclude(user.id),
    });
    return toRecipeResponse(recipe);
  }

  /** Deletes the recipe with its photos, videos, comments and comment images. */
  async remove(id: string, user: UserMetadata): Promise<void> {
    const recipe = await this.prisma.recipe.findUnique({
      where: { id },
      select: {
        authorId: true,
        media: { select: { url: true, thumbnailUrl: true } },
        comments: { select: { images: { select: { url: true } } } },
      },
    });
    if (recipe === null) {
      throw new NotFoundException(`Recipe ${id} not found`);
    }
    assertCanModify(user, recipe.authorId, "recipes");

    await this.prisma.recipe.delete({ where: { id } });
    await this.media.deleteFiles([
      ...recipe.media.flatMap((item) => [item.url, item.thumbnailUrl]),
      ...recipe.comments.flatMap((comment) => comment.images.map((image) => image.url)),
    ]);
  }

  /** Adds one photo or video at the end of the recipe's gallery. */
  async addMedia(
    recipeId: string,
    user: UserMetadata,
    file?: Express.Multer.File,
    thumbnail?: Express.Multer.File,
  ): Promise<RecipeResponse> {
    const recipe = await this.findOwnerOrFail(recipeId);
    assertCanModify(user, recipe.authorId, "recipes");
    if (file === undefined) {
      throw new BadRequestException("Attach a photo or video in the file field");
    }
    if (thumbnail !== undefined && this.media.mediaTypeOf(file) !== "video") {
      throw new BadRequestException("Only videos can have a thumbnail");
    }
    if ((await this.prisma.recipeMedia.count({ where: { recipeId } })) >= MAX_RECIPE_MEDIA) {
      throw new BadRequestException(TOO_MANY_MEDIA);
    }

    const stored = await this.media.saveMedia("recipes", file);
    let thumbnailUrl: string | null = null;
    try {
      if (thumbnail !== undefined) {
        thumbnailUrl = await this.media.saveImage("recipes", thumbnail);
      }
      await this.prisma.$transaction(async (tx) => {
        await RecipesService.lockRecipe(tx, recipeId);
        const position = await tx.recipeMedia.count({ where: { recipeId } });
        if (position >= MAX_RECIPE_MEDIA) {
          throw new BadRequestException(TOO_MANY_MEDIA);
        }
        await tx.recipeMedia.create({
          data: { recipeId, type: stored.type, url: stored.url, thumbnailUrl, position },
        });
      });
    } catch (error) {
      await this.media.deleteFiles([stored.url, thumbnailUrl]);
      throw error;
    }
    return this.findOne(recipeId, user.id);
  }

  async removeMedia(
    recipeId: string,
    mediaId: string,
    user: UserMetadata,
  ): Promise<RecipeResponse> {
    const recipe = await this.findOwnerOrFail(recipeId);
    assertCanModify(user, recipe.authorId, "recipes");

    const removed = await this.prisma.$transaction(async (tx) => {
      await RecipesService.lockRecipe(tx, recipeId);
      const item = await tx.recipeMedia.findFirst({ where: { id: mediaId, recipeId } });
      if (item === null) {
        throw new NotFoundException(`Media ${mediaId} not found on recipe ${recipeId}`);
      }
      await tx.recipeMedia.delete({ where: { id: mediaId } });
      const remaining = await tx.recipeMedia.findMany({
        where: { recipeId },
        orderBy: { position: "asc" },
        select: { id: true },
      });
      for (const [position, other] of remaining.entries()) {
        await tx.recipeMedia.update({ where: { id: other.id }, data: { position } });
      }
      return item;
    });
    await this.media.deleteFiles([removed.url, removed.thumbnailUrl]);
    return this.findOne(recipeId, user.id);
  }

  /** `mediaIds` must list every photo and video of the recipe exactly once. */
  async reorderMedia(
    recipeId: string,
    mediaIds: string[],
    user: UserMetadata,
  ): Promise<RecipeResponse> {
    const recipe = await this.findOwnerOrFail(recipeId);
    assertCanModify(user, recipe.authorId, "recipes");

    await this.prisma.$transaction(async (tx) => {
      await RecipesService.lockRecipe(tx, recipeId);
      const current = await tx.recipeMedia.findMany({
        where: { recipeId },
        select: { id: true },
      });
      const currentIds = new Set(current.map((item) => item.id));
      const isSameSet =
        mediaIds.length === currentIds.size &&
        new Set(mediaIds).size === mediaIds.length &&
        mediaIds.every((id) => currentIds.has(id));
      if (!isSameSet) {
        throw new BadRequestException("List every photo and video of the recipe exactly once");
      }
      for (const [position, id] of mediaIds.entries()) {
        await tx.recipeMedia.update({ where: { id }, data: { position } });
      }
    });
    return this.findOne(recipeId, user.id);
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
      select: { id: true, authorId: true },
    });
    if (recipe === null) {
      throw new NotFoundException(`Recipe ${id} not found`);
    }
    return recipe;
  }

  /** Gallery changes on one recipe run one at a time, so the 10-item limit and positions stay correct. */
  private static async lockRecipe(tx: Prisma.TransactionClient, recipeId: string): Promise<void> {
    await tx.$queryRaw`SELECT "id" FROM "Recipe" WHERE "id" = ${recipeId} FOR UPDATE`;
  }

  private async likeCount(recipeId: string): Promise<number> {
    return this.prisma.recipeLike.count({ where: { recipeId } });
  }

  private static ingredientRows(ingredients: IngredientInputDto[]) {
    return ingredients.map((ingredient, position) => ({
      name: ingredient.name,
      amount: ingredient.amount ?? null,
      unit: ingredient.unit ?? null,
      position,
    }));
  }

  private static unique<T>(values: T[]): T[] {
    return [...new Set(values)];
  }
}
