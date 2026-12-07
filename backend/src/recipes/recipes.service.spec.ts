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
  recipeMedia: {
    count: jest.fn(),
    create: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  recipeLike: { upsert: jest.fn(), deleteMany: jest.fn(), count: jest.fn() },
  savedRecipe: { upsert: jest.fn(), deleteMany: jest.fn(), findMany: jest.fn() },
  $transaction: jest.fn(),
  $queryRaw: jest.fn(),
};

const mediaMock = {
  mediaTypeOf: jest.fn(),
  saveImage: jest.fn(),
  saveMedia: jest.fn(),
  saveAllMedia: jest.fn(),
  deleteFiles: jest.fn(),
};

const author: UserMetadata = { id: "author-id", email: "mika@hexwhisk.app", role: "USER" };
const stranger: UserMetadata = { id: "other-id", email: "other@hexwhisk.app", role: "USER" };
const moderator: UserMetadata = { id: "mod-id", email: "mod@hexwhisk.app", role: "MODERATOR" };

const upload = (mimetype: string) =>
  ({ mimetype, size: 100, path: "/tmp/upload" }) as Express.Multer.File;

function mediaRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "media-1",
    recipeId: "recipe-id",
    type: "image",
    url: "/media/recipes/a.jpg",
    thumbnailUrl: null,
    position: 0,
    createdAt: new Date("2026-12-01T10:00:00Z"),
    ...overrides,
  };
}

function recipeRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: "recipe-id",
    title: "Midnight miso noodles",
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
      { id: "i2", recipeId: "recipe-id", position: 1, name: "salt to taste", amount: null, unit: null },
    ],
    media: [],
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
    prismaMock.recipe.findUnique.mockReset();
    prismaMock.$transaction.mockImplementation(async (work: (tx: typeof prismaMock) => unknown) =>
      work(prismaMock),
    );
    mediaMock.saveAllMedia.mockResolvedValue([]);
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
      ingredients: [
        { amount: 400, unit: "g", name: "cooked udon" },
        { amount: 2, unit: null, name: "eggs" },
        { name: "salt to taste" },
      ],
      steps: ["Crisp the tofu.", "Toss & top."],
      calories: 480,
    };

    it("stores ingredients in order and returns the app's Recipe shape", async () => {
      prismaMock.recipe.create.mockResolvedValue(recipeRecord());

      const result = await service.create(dto, author.id);

      const { data } = prismaMock.recipe.create.mock.calls[0][0];
      expect(data).toMatchObject({
        title: "Midnight miso noodles",
        difficulty: "easy",
        tags: ["vegetarian", "quick"],
        steps: ["Crisp the tofu.", "Toss & top."],
        calories: 480,
        proteinGrams: 0,
        authorId: author.id,
        media: { create: [] },
      });
      expect(data.ingredients.create).toEqual([
        { name: "cooked udon", amount: 400, unit: "g", position: 0 },
        { name: "eggs", amount: 2, unit: null, position: 1 },
        { name: "salt to taste", amount: null, unit: null, position: 2 },
      ]);
      expect(result).toMatchObject({
        id: "recipe-id",
        creator: { id: author.id, name: "Mika Moon", handle: "mikamoon", avatarUrl: null },
        photoUrl: null,
        media: [],
        nutritionPerServing: { calories: 480, proteinGrams: 24, carbsGrams: 60, fatGrams: 16 },
        ingredients: [
          { amount: 400, unit: "g", name: "cooked udon" },
          { amount: null, unit: null, name: "salt to taste" },
        ],
        likeCount: 3,
        commentCount: 1,
        isLiked: true,
        isSaved: false,
      });
    });

    it("stores photos and videos in upload order", async () => {
      const files = [upload("image/jpeg"), upload("video/mp4")];
      mediaMock.saveAllMedia.mockResolvedValue([
        { type: "image", url: "/media/recipes/a.jpg" },
        { type: "video", url: "/media/recipes/b.mp4" },
      ]);
      prismaMock.recipe.create.mockResolvedValue(recipeRecord());

      await service.create(dto, author.id, files);

      expect(mediaMock.saveAllMedia).toHaveBeenCalledWith("recipes", files);
      expect(prismaMock.recipe.create.mock.calls[0][0].data.media).toEqual({
        create: [
          { type: "image", url: "/media/recipes/a.jpg", position: 0 },
          { type: "video", url: "/media/recipes/b.mp4", position: 1 },
        ],
      });
    });

    it("removes the stored files when saving the recipe fails", async () => {
      mediaMock.saveAllMedia.mockResolvedValue([{ type: "image", url: "/media/recipes/a.jpg" }]);
      prismaMock.recipe.create.mockRejectedValue(new Error("database down"));

      await expect(service.create(dto, author.id, [upload("image/jpeg")])).rejects.toThrow(
        "database down",
      );
      expect(mediaMock.deleteFiles).toHaveBeenCalledWith(["/media/recipes/a.jpg"]);
    });

    it("rejects more than 10 photos or videos", async () => {
      const files = Array.from({ length: 11 }, () => upload("image/png"));
      await expect(service.create(dto, author.id, files)).rejects.toThrow(BadRequestException);
      expect(mediaMock.saveAllMedia).not.toHaveBeenCalled();
    });
  });

  describe("cover photo", () => {
    it("uses the first photo as the cover", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(
        recipeRecord({
          media: [
            mediaRow({ id: "m1", type: "image", url: "/media/recipes/first.jpg" }),
            mediaRow({ id: "m2", type: "image", url: "/media/recipes/second.jpg", position: 1 }),
          ],
        }),
      );
      const recipe = await service.findOne("recipe-id");
      expect(recipe.photoUrl).toBe("/media/recipes/first.jpg");
      expect(recipe.media).toEqual([
        { id: "m1", type: "image", url: "/media/recipes/first.jpg", thumbnailUrl: null },
        { id: "m2", type: "image", url: "/media/recipes/second.jpg", thumbnailUrl: null },
      ]);
    });

    it("uses a leading video's thumbnail as the cover", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(
        recipeRecord({
          media: [
            mediaRow({ type: "video", url: "/media/recipes/v.mp4", thumbnailUrl: "/media/recipes/t.jpg" }),
          ],
        }),
      );
      await expect(service.findOne("recipe-id")).resolves.toMatchObject({
        photoUrl: "/media/recipes/t.jpg",
      });
    });

    it("skips videos without a thumbnail", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(
        recipeRecord({
          media: [
            mediaRow({ type: "video", url: "/media/recipes/v.mp4" }),
            mediaRow({ type: "image", url: "/media/recipes/p.jpg", position: 1 }),
          ],
        }),
      );
      await expect(service.findOne("recipe-id")).resolves.toMatchObject({
        photoUrl: "/media/recipes/p.jpg",
      });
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

    it("filters by author and paginates", async () => {
      await service.findAll({ authorId: "author-id", limit: 10, offset: 20 });
      expect(prismaMock.recipe.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { authorId: "author-id" }, take: 10, skip: 20 }),
      );
    });
  });

  it("findOne throws when the recipe is missing", async () => {
    prismaMock.recipe.findUnique.mockResolvedValue(null);
    await expect(service.findOne("missing")).rejects.toThrow(NotFoundException);
  });

  describe("update", () => {
    beforeEach(() => {
      prismaMock.recipe.findUnique.mockResolvedValue({ id: "recipe-id", authorId: author.id });
      prismaMock.recipe.update.mockResolvedValue(recipeRecord());
    });

    it("lets the author replace ingredients", async () => {
      await service.update(
        "recipe-id",
        { ingredients: [{ amount: 2, unit: null, name: "eggs" }, { amount: 1, unit: "pinch", name: "salt" }] },
        author,
      );
      expect(prismaMock.recipe.update.mock.calls[0][0].data.ingredients).toEqual({
        deleteMany: {},
        create: [
          { name: "eggs", amount: 2, unit: null, position: 0 },
          { name: "salt", amount: 1, unit: "pinch", position: 1 },
        ],
      });
    });

    it("replaces the steps without touching ingredients", async () => {
      await service.update("recipe-id", { steps: ["Whisk.", "Fry."] }, author);
      const { data } = prismaMock.recipe.update.mock.calls[0][0];
      expect(data.steps).toEqual(["Whisk.", "Fry."]);
      expect(data.ingredients).toBeUndefined();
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
    const withFiles = {
      authorId: author.id,
      media: [
        { url: "/media/recipes/a.jpg", thumbnailUrl: null },
        { url: "/media/recipes/b.mp4", thumbnailUrl: "/media/recipes/b.jpg" },
      ],
      comments: [{ images: [{ url: "/media/comments/c.png" }] }, { images: [] }],
    };

    it("deletes the recipe with every photo, video, thumbnail and comment image", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(withFiles);
      await service.remove("recipe-id", author);
      expect(prismaMock.recipe.delete).toHaveBeenCalledWith({ where: { id: "recipe-id" } });
      expect(mediaMock.deleteFiles).toHaveBeenCalledWith([
        "/media/recipes/a.jpg",
        null,
        "/media/recipes/b.mp4",
        "/media/recipes/b.jpg",
        "/media/comments/c.png",
      ]);
    });

    it("forbids other users", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(withFiles);
      await expect(service.remove("recipe-id", stranger)).rejects.toThrow(ForbiddenException);
      expect(prismaMock.recipe.delete).not.toHaveBeenCalled();
      expect(mediaMock.deleteFiles).not.toHaveBeenCalled();
    });

    it("throws when the recipe is missing", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(null);
      await expect(service.remove("missing", author)).rejects.toThrow(NotFoundException);
    });
  });

  describe("addMedia", () => {
    beforeEach(() => {
      prismaMock.recipe.findUnique
        .mockResolvedValueOnce({ id: "recipe-id", authorId: author.id })
        .mockResolvedValueOnce(recipeRecord());
      prismaMock.recipeMedia.count.mockResolvedValue(2);
    });

    it("adds a photo at the end of the gallery while holding the recipe lock", async () => {
      mediaMock.mediaTypeOf.mockReturnValue("image");
      mediaMock.saveMedia.mockResolvedValue({ type: "image", url: "/media/recipes/new.jpg" });

      await service.addMedia("recipe-id", author, upload("image/jpeg"));

      expect(prismaMock.$transaction).toHaveBeenCalled();
      expect(prismaMock.$queryRaw).toHaveBeenCalled();
      expect(prismaMock.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
        prismaMock.recipeMedia.create.mock.invocationCallOrder[0],
      );

      expect(prismaMock.recipeMedia.create).toHaveBeenCalledWith({
        data: {
          recipeId: "recipe-id",
          type: "image",
          url: "/media/recipes/new.jpg",
          thumbnailUrl: null,
          position: 2,
        },
      });
    });

    it("adds a video with its thumbnail", async () => {
      mediaMock.mediaTypeOf.mockReturnValue("video");
      mediaMock.saveMedia.mockResolvedValue({ type: "video", url: "/media/recipes/clip.mp4" });
      mediaMock.saveImage.mockResolvedValue("/media/recipes/clip.jpg");

      await service.addMedia("recipe-id", author, upload("video/mp4"), upload("image/jpeg"));

      expect(prismaMock.recipeMedia.create.mock.calls[0][0].data).toMatchObject({
        type: "video",
        url: "/media/recipes/clip.mp4",
        thumbnailUrl: "/media/recipes/clip.jpg",
      });
    });

    it("rejects a thumbnail for a photo", async () => {
      mediaMock.mediaTypeOf.mockReturnValue("image");
      await expect(
        service.addMedia("recipe-id", author, upload("image/jpeg"), upload("image/jpeg")),
      ).rejects.toThrow(BadRequestException);
      expect(mediaMock.saveMedia).not.toHaveBeenCalled();
    });

    it("rejects a request without a file", async () => {
      await expect(service.addMedia("recipe-id", author)).rejects.toThrow(BadRequestException);
    });

    it("rejects the item and removes its file when another upload filled the gallery first", async () => {
      mediaMock.mediaTypeOf.mockReturnValue("image");
      mediaMock.saveMedia.mockResolvedValue({ type: "image", url: "/media/recipes/late.jpg" });
      prismaMock.recipeMedia.count.mockResolvedValueOnce(9).mockResolvedValueOnce(10);

      await expect(service.addMedia("recipe-id", author, upload("image/png"))).rejects.toThrow(
        BadRequestException,
      );
      expect(prismaMock.recipeMedia.create).not.toHaveBeenCalled();
      expect(mediaMock.deleteFiles).toHaveBeenCalledWith(["/media/recipes/late.jpg", null]);
    });

    it("rejects an 11th item", async () => {
      mediaMock.mediaTypeOf.mockReturnValue("image");
      prismaMock.recipeMedia.count.mockResolvedValue(10);
      await expect(service.addMedia("recipe-id", author, upload("image/png"))).rejects.toThrow(
        BadRequestException,
      );
      expect(mediaMock.saveMedia).not.toHaveBeenCalled();
    });

    it("removes the stored files when saving the row fails", async () => {
      mediaMock.mediaTypeOf.mockReturnValue("video");
      mediaMock.saveMedia.mockResolvedValue({ type: "video", url: "/media/recipes/clip.mp4" });
      mediaMock.saveImage.mockResolvedValue("/media/recipes/clip.jpg");
      prismaMock.recipeMedia.create.mockRejectedValueOnce(new Error("database down"));

      await expect(
        service.addMedia("recipe-id", author, upload("video/mp4"), upload("image/jpeg")),
      ).rejects.toThrow("database down");
      expect(mediaMock.deleteFiles).toHaveBeenCalledWith([
        "/media/recipes/clip.mp4",
        "/media/recipes/clip.jpg",
      ]);
    });

    it("forbids other users", async () => {
      await expect(service.addMedia("recipe-id", stranger, upload("image/png"))).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe("removeMedia", () => {
    beforeEach(() => {
      prismaMock.recipe.findUnique
        .mockResolvedValueOnce({ id: "recipe-id", authorId: author.id })
        .mockResolvedValueOnce(recipeRecord());
    });

    it("deletes the item and its files and closes the gap in positions", async () => {
      prismaMock.recipeMedia.findFirst.mockResolvedValue(
        mediaRow({ id: "m2", type: "video", url: "/media/recipes/v.mp4", thumbnailUrl: "/media/recipes/t.jpg" }),
      );
      prismaMock.recipeMedia.findMany.mockResolvedValue([{ id: "m1" }, { id: "m3" }]);

      await service.removeMedia("recipe-id", "m2", author);

      expect(prismaMock.$queryRaw).toHaveBeenCalled();

      expect(prismaMock.recipeMedia.delete).toHaveBeenCalledWith({ where: { id: "m2" } });
      expect(prismaMock.recipeMedia.update).toHaveBeenCalledWith({
        where: { id: "m1" },
        data: { position: 0 },
      });
      expect(prismaMock.recipeMedia.update).toHaveBeenCalledWith({
        where: { id: "m3" },
        data: { position: 1 },
      });
      expect(mediaMock.deleteFiles).toHaveBeenCalledWith([
        "/media/recipes/v.mp4",
        "/media/recipes/t.jpg",
      ]);
    });

    it("throws when the item is not on this recipe", async () => {
      prismaMock.recipeMedia.findFirst.mockResolvedValue(null);
      await expect(service.removeMedia("recipe-id", "other", author)).rejects.toThrow(
        NotFoundException,
      );
      expect(mediaMock.deleteFiles).not.toHaveBeenCalled();
    });
  });

  describe("reorderMedia", () => {
    beforeEach(() => {
      prismaMock.recipe.findUnique
        .mockResolvedValueOnce({ id: "recipe-id", authorId: author.id })
        .mockResolvedValueOnce(recipeRecord());
      prismaMock.recipeMedia.findMany.mockResolvedValue([{ id: "m1" }, { id: "m2" }, { id: "m3" }]);
    });

    it("stores the new order while holding the recipe lock", async () => {
      await service.reorderMedia("recipe-id", ["m3", "m1", "m2"], author);
      expect(prismaMock.$queryRaw).toHaveBeenCalled();
      expect(prismaMock.recipeMedia.update.mock.calls.map((call) => call[0])).toEqual([
        { where: { id: "m3" }, data: { position: 0 } },
        { where: { id: "m1" }, data: { position: 1 } },
        { where: { id: "m2" }, data: { position: 2 } },
      ]);
    });

    it.each([
      ["a missing item", ["m1", "m2"]],
      ["a duplicate", ["m1", "m1", "m2"]],
      ["an unknown id", ["m1", "m2", "m4"]],
    ])("rejects a list with %s", async (_case, ids) => {
      await expect(service.reorderMedia("recipe-id", ids, author)).rejects.toThrow(
        BadRequestException,
      );
      expect(prismaMock.recipeMedia.update).not.toHaveBeenCalled();
    });
  });

  describe("likes and saves", () => {
    beforeEach(() => {
      prismaMock.recipe.findUnique.mockResolvedValue({ id: "recipe-id", authorId: author.id });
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
      prismaMock.savedRecipe.findMany.mockResolvedValue([
        { recipe: recipeRecord({ savedBy: [{ userId: stranger.id }] }) },
      ]);
      const saved = await service.findSaved(stranger.id);
      expect(saved).toHaveLength(1);
      expect(saved[0].isSaved).toBe(true);
    });

    it("removes a save", async () => {
      await expect(service.unsave("recipe-id", stranger.id)).resolves.toEqual({ isSaved: false });
      expect(prismaMock.savedRecipe.deleteMany).toHaveBeenCalledWith({
        where: { userId: stranger.id, recipeId: "recipe-id" },
      });
    });

    it("does not like or save a recipe that does not exist", async () => {
      prismaMock.recipe.findUnique.mockResolvedValue(null);
      await expect(service.like("missing", stranger.id)).rejects.toThrow(NotFoundException);
      await expect(service.save("missing", stranger.id)).rejects.toThrow(NotFoundException);
      expect(prismaMock.recipeLike.upsert).not.toHaveBeenCalled();
      expect(prismaMock.savedRecipe.upsert).not.toHaveBeenCalled();
    });
  });
});
