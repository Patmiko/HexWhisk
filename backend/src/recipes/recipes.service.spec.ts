import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { MediaService } from "../media/media.service";
import { PrismaService } from "../prisma/prisma.service";
import type { UserMetadata } from "../user/dto/user-metadata";
import { RecipesService } from "./recipes.service";

const prismaMock = {
  recipe: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  recipeLike: { upsert: jest.fn(), deleteMany: jest.fn(), count: jest.fn() },
  savedRecipe: { upsert: jest.fn(), deleteMany: jest.fn(), findMany: jest.fn() },
};

const mediaMock = {
  saveImage: jest.fn(),
  deleteImage: jest.fn(),
};

const author: UserMetadata = { id: "author-id", email: "mika@hexwhisk.app", role: "USER" };
const stranger: UserMetadata = { id: "other-id", email: "other@hexwhisk.app", role: "USER" };
const moderator: UserMetadata = { id: "mod-id", email: "mod@hexwhisk.app", role: "MODERATOR" };

function recipeRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: "recipe-id",
    title: "Midnight miso noodles",
    photoUrl: "/media/recipes/old.jpg",
    cookTimeMinutes: 20,
    difficulty: "easy",
    servings: 2,
    tags: ["vegetarian", "quick"],
    steps: ["Crisp the tofu.", "Toss & top."],
    calories: 480,
    proteinGrams: 24,
    carbsGrams: 60,
    fatGrams: 16,
    authorId: author.id,
    createdAt: new Date("2026-12-01T10:00:00Z"),
    updatedAt: new Date("2026-12-01T10:00:00Z"),
    author: { id: author.id, name: "Mika Moon", handle: "mikamoon", avatarUrl: null },
    ingredients: [
      { id: "i1", recipeId: "recipe-id", position: 0, name: "cooked udon", amount: 400, unit: "g" },
      { id: "i2", recipeId: "recipe-id", position: 1, name: "salt to taste", amount: null, unit: "piece" },
    ],
    _count: { likes: 3, comments: 1 },
    likes: [{ userId: author.id }],
    savedBy: [],
    ...overrides,
  };
}

describe("RecipesService", () => {
  let service: RecipesService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        RecipesService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: MediaService, useValue: mediaMock },
      ],
    }).compile();
    service = module.get(RecipesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("create", () => {
    const dto = {
      title: "Midnight miso noodles",
      servings: 2,
      cookTimeMinutes: 20,
      tags: ["vegetarian" as const, "quick" as const, "quick" as const],
      ingredientsText: "400 g cooked udon\nsalt to taste",
      preparationText: "1. Crisp the tofu.\n2. Toss & top.",
      calories: 480,
    };

    it("parses the text fields, stores the photo and returns the app's Recipe shape", async () => {
      mediaMock.saveImage.mockResolvedValue("/media/recipes/new.jpg");
      prismaMock.recipe.create.mockResolvedValue(recipeRecord());
      const photo = { mimetype: "image/jpeg", buffer: Buffer.from("x") } as Express.Multer.File;

      const result = await service.create(dto, author.id, photo);

      const { data } = prismaMock.recipe.create.mock.calls[0][0];
      expect(data).toMatchObject({
        title: "Midnight miso noodles",
        photoUrl: "/media/recipes/new.jpg",
        difficulty: "easy",
        tags: ["vegetarian", "quick"],
        steps: ["Crisp the tofu.", "Toss & top."],
        calories: 480,
        proteinGrams: 0,
        authorId: author.id,
      });
      expect(data.ingredients.create).toEqual([
        { name: "cooked udon", amount: 400, unit: "g", position: 0 },
        { name: "salt to taste", amount: null, unit: "piece", position: 1 },
      ]);
      expect(result).toMatchObject({
        id: "recipe-id",
        creator: { id: author.id, name: "Mika Moon", handle: "mikamoon", avatarUrl: null },
        nutritionPerServing: { calories: 480, proteinGrams: 24, carbsGrams: 60, fatGrams: 16 },
        ingredients: [
          { amount: 400, unit: "g", name: "cooked udon" },
          { amount: null, unit: "piece", name: "salt to taste" },
        ],
        likeCount: 3,
        commentCount: 1,
        isLiked: true,
        isSaved: false,
      });
    });

    it("creates a recipe without a photo", async () => {
      prismaMock.recipe.create.mockResolvedValue(recipeRecord({ photoUrl: null }));
      await service.create(dto, author.id);
      expect(mediaMock.saveImage).not.toHaveBeenCalled();
      expect(prismaMock.recipe.create.mock.calls[0][0].data.photoUrl).toBeNull();
    });

    it("rejects a recipe whose preparation has no steps", async () => {
      await expect(
        service.create({ ...dto, preparationText: "  \n " }, author.id),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.recipe.create).not.toHaveBeenCalled();
    });
  });

  describe("findAll", () => {
    beforeEach(() => {
      prismaMock.recipe.findMany.mockResolvedValue([recipeRecord()]);
    });

    it("defaults to newest first, 50 per page", async () => {
      await service.findAll({});
      expect(prismaMock.recipe.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
          orderBy: [{ createdAt: "desc" }],
          take: 50,
          skip: 0,
        }),
      );
    });

    it("searches, filters by all tags and sorts by most loved", async () => {
      await service.findAll({ q: "miso", tags: ["quick", "vegetarian"], sort: "mostLoved" }, "viewer");
      const call = prismaMock.recipe.findMany.mock.calls[0][0];
      expect(call.where.tags).toEqual({ hasEvery: ["quick", "vegetarian"] });
      expect(call.where.OR).toHaveLength(4);
      expect(call.orderBy[0]).toEqual({ likes: { _count: "desc" } });
      expect(call.include.likes.where).toEqual({ userId: "viewer" });
    });

    it("sorts by cook time for quickest", async () => {
      await service.findAll({ sort: "quickest" });
      expect(prismaMock.recipe.findMany.mock.calls[0][0].orderBy[0]).toEqual({
        cookTimeMinutes: "asc",
      });
    });
  });

  it("findOne throws when the recipe is missing", async () => {
    prismaMock.recipe.findUnique.mockResolvedValue(null);
    await expect(service.findOne("missing")).rejects.toThrow(NotFoundException);
  });

  describe("update", () => {
    beforeEach(() => {
      prismaMock.recipe.findUnique.mockResolvedValue({
        id: "recipe-id",
        authorId: author.id,
        photoUrl: "/media/recipes/old.jpg",
      });
      prismaMock.recipe.update.mockResolvedValue(recipeRecord());
    });

    it("lets the author replace ingredients and the photo", async () => {
      mediaMock.saveImage.mockResolvedValue("/media/recipes/new.jpg");
      const photo = { mimetype: "image/png", buffer: Buffer.from("x") } as Express.Multer.File;

      await service.update("recipe-id", { ingredientsText: "2 eggs" }, author, photo);

      const { data } = prismaMock.recipe.update.mock.calls[0][0];
      expect(data.ingredients).toEqual({
        deleteMany: {},
        create: [{ name: "eggs", amount: 2, unit: "piece", position: 0 }],
      });
      expect(data.photoUrl).toBe("/media/recipes/new.jpg");
      expect(mediaMock.deleteImage).toHaveBeenCalledWith("/media/recipes/old.jpg");
    });

    it("lets a moderator edit someone else's recipe", async () => {
      await service.update("recipe-id", { title: "Better title" }, moderator);
      expect(prismaMock.recipe.update).toHaveBeenCalled();
    });

    it("forbids other users", async () => {
      await expect(service.update("recipe-id", { title: "x" }, stranger)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prismaMock.recipe.update).not.toHaveBeenCalled();
    });
  });

  describe("remove", () => {
    it("deletes the recipe and its photo", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue({
        id: "recipe-id",
        authorId: author.id,
        photoUrl: "/media/recipes/old.jpg",
      });
      await service.remove("recipe-id", author);
      expect(prismaMock.recipe.delete).toHaveBeenCalledWith({ where: { id: "recipe-id" } });
      expect(mediaMock.deleteImage).toHaveBeenCalledWith("/media/recipes/old.jpg");
    });

    it("throws when the recipe is missing", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(null);
      await expect(service.remove("missing", author)).rejects.toThrow(NotFoundException);
    });
  });

  describe("likes and saves", () => {
    beforeEach(() => {
      prismaMock.recipe.findUnique.mockResolvedValue({ id: "recipe-id", authorId: author.id, photoUrl: null });
    });

    it("likes idempotently and returns the new count", async () => {
      prismaMock.recipeLike.count.mockResolvedValue(4);
      await expect(service.like("recipe-id", stranger.id)).resolves.toEqual({
        isLiked: true,
        likeCount: 4,
      });
      expect(prismaMock.recipeLike.upsert).toHaveBeenCalledWith({
        where: { userId_recipeId: { userId: stranger.id, recipeId: "recipe-id" } },
        create: { userId: stranger.id, recipeId: "recipe-id" },
        update: {},
      });
    });

    it("unlikes", async () => {
      prismaMock.recipeLike.count.mockResolvedValue(3);
      await expect(service.unlike("recipe-id", stranger.id)).resolves.toEqual({
        isLiked: false,
        likeCount: 3,
      });
    });

    it("saves and lists saved recipes", async () => {
      await expect(service.save("recipe-id", stranger.id)).resolves.toEqual({ isSaved: true });
      prismaMock.savedRecipe.findMany.mockResolvedValue([{ recipe: recipeRecord({ savedBy: [{ userId: stranger.id }] }) }]);
      const saved = await service.findSaved(stranger.id);
      expect(saved).toHaveLength(1);
      expect(saved[0].isSaved).toBe(true);
    });
  });
  describe("more cases", () => {
    const ownedRecipe = { id: "recipe-id", authorId: author.id, photoUrl: null };

    it("rejects a recipe with no ingredients", async () => {
      await expect(
        service.create(
          {
            title: "Empty",
            servings: 1,
            cookTimeMinutes: 5,
            ingredientsText: " \n ",
            preparationText: "Stir.",
          },
          author.id,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.recipe.create).not.toHaveBeenCalled();
    });

    it("filters by author and paginates", async () => {
      prismaMock.recipe.findMany.mockResolvedValue([]);
      await service.findAll({ authorId: "author-id", limit: 10, offset: 20 });
      expect(prismaMock.recipe.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { authorId: "author-id" },
          take: 10,
          skip: 20,
        }),
      );
    });

    it("replaces the steps without touching ingredients or the photo", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(ownedRecipe);
      prismaMock.recipe.update.mockResolvedValue(recipeRecord());

      await service.update("recipe-id", { preparationText: "1. Whisk.\n2. Fry." }, author);

      const { data } = prismaMock.recipe.update.mock.calls[0][0];
      expect(data.steps).toEqual(["Whisk.", "Fry."]);
      expect(data.ingredients).toBeUndefined();
      expect(data.photoUrl).toBeUndefined();
      expect(mediaMock.saveImage).not.toHaveBeenCalled();
      expect(mediaMock.deleteImage).not.toHaveBeenCalled();
    });

    it("lets the author remove their own recipe", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(ownedRecipe);
      await service.remove("recipe-id", author);
      expect(prismaMock.recipe.delete).toHaveBeenCalledWith({ where: { id: "recipe-id" } });
    });

    it("forbids other users from removing a recipe", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(ownedRecipe);
      await expect(service.remove("recipe-id", stranger)).rejects.toThrow(ForbiddenException);
      expect(prismaMock.recipe.delete).not.toHaveBeenCalled();
    });

    it("does not like or save a recipe that does not exist", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(null);
      await expect(service.like("missing", stranger.id)).rejects.toThrow(NotFoundException);
      await expect(service.save("missing", stranger.id)).rejects.toThrow(NotFoundException);
      expect(prismaMock.recipeLike.upsert).not.toHaveBeenCalled();
      expect(prismaMock.savedRecipe.upsert).not.toHaveBeenCalled();
    });

    it("removes a save and returns an empty saved list", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(ownedRecipe);
      await expect(service.unsave("recipe-id", stranger.id)).resolves.toEqual({ isSaved: false });
      expect(prismaMock.savedRecipe.deleteMany).toHaveBeenCalledWith({
        where: { userId: stranger.id, recipeId: "recipe-id" },
      });

      prismaMock.savedRecipe.findMany.mockResolvedValue([]);
      await expect(service.findSaved(stranger.id)).resolves.toEqual([]);
    });
  });
});
