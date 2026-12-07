import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { PrismaService } from "../prisma/prisma.service";
import type { UserMetadata } from "../user/dto/user-metadata";
import { CommentsService } from "./comments.service";

const prismaMock = {
  recipe: { findUnique: jest.fn() },
  comment: { findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), delete: jest.fn() },
  commentLike: { upsert: jest.fn(), deleteMany: jest.fn(), count: jest.fn() },
};

const luna = { id: "luna-id", name: "Luna Chen", handle: "lunachen", avatarUrl: null };
const jules = { id: "jules-id", name: "Jules Park", handle: "julespark", avatarUrl: null };

function commentRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: "comment-id",
    text: "Looks great",
    photoUrl: null,
    recipeId: "recipe-id",
    authorId: luna.id,
    parentId: null,
    mentionedUserId: null,
    createdAt: new Date("2026-12-01T10:00:00Z"),
    updatedAt: new Date("2026-12-01T10:00:00Z"),
    author: luna,
    mentionedUser: null,
    _count: { likes: 2 },
    likes: [],
    ...overrides,
  };
}

describe("CommentsService", () => {
  let service: CommentsService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [CommentsService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();
    service = module.get(CommentsService);
    prismaMock.recipe.findUnique.mockResolvedValue({ id: "recipe-id" });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("lists top-level comments with nested replies in the app's shape", async () => {
    prismaMock.comment.findMany.mockResolvedValue([
      commentRecord({
        likes: [{ userId: "viewer" }],
        replies: [
          commentRecord({ id: "reply-id", parentId: "comment-id", author: jules, mentionedUser: luna }),
        ],
      }),
    ]);

    const [comment] = await service.findForRecipe("recipe-id", "viewer");

    expect(prismaMock.comment.findMany.mock.calls[0][0].where).toEqual({
      recipeId: "recipe-id",
      parentId: null,
    });
    expect(comment).toMatchObject({
      id: "comment-id",
      author: { name: "Luna Chen", handle: "lunachen" },
      likeCount: 2,
      isLiked: true,
      mentionedName: null,
    });
    expect(comment.replies[0]).toMatchObject({ id: "reply-id", mentionedName: "Luna Chen", replies: [] });
  });

  it("throws when the recipe does not exist", async () => {
    prismaMock.recipe.findUnique.mockResolvedValue(null);
    await expect(service.findForRecipe("missing")).rejects.toThrow(NotFoundException);
  });

  describe("create", () => {
    beforeEach(() => {
      prismaMock.comment.create.mockResolvedValue(commentRecord());
    });

    it("creates a top-level comment", async () => {
      await service.create("recipe-id", { text: "Yum" }, luna.id);
      expect(prismaMock.comment.create.mock.calls[0][0].data).toEqual({
        text: "Yum",
        recipeId: "recipe-id",
        authorId: luna.id,
        parentId: null,
        mentionedUserId: null,
      });
    });

    it("replies to a top-level comment without a mention", async () => {
      prismaMock.comment.findUnique.mockResolvedValue({
        id: "top", recipeId: "recipe-id", parentId: null, authorId: luna.id,
      });
      await service.create("recipe-id", { text: "Agreed", parentId: "top" }, jules.id);
      expect(prismaMock.comment.create.mock.calls[0][0].data).toMatchObject({
        parentId: "top",
        mentionedUserId: null,
      });
    });

    it("attaches a reply to a reply to the thread and mentions its author", async () => {
      prismaMock.comment.findUnique.mockResolvedValue({
        id: "reply", recipeId: "recipe-id", parentId: "top", authorId: luna.id,
      });
      await service.create("recipe-id", { text: "@Luna same!", parentId: "reply" }, jules.id);
      expect(prismaMock.comment.create.mock.calls[0][0].data).toMatchObject({
        parentId: "top",
        mentionedUserId: luna.id,
      });
    });

    it("rejects replies to a comment on another recipe", async () => {
      prismaMock.comment.findUnique.mockResolvedValue({
        id: "top", recipeId: "other-recipe", parentId: null, authorId: luna.id,
      });
      await expect(
        service.create("recipe-id", { text: "Hi", parentId: "top" }, jules.id),
      ).rejects.toThrow(BadRequestException);
    });

    it("rejects replies to a missing comment", async () => {
      prismaMock.comment.findUnique.mockResolvedValue(null);
      await expect(
        service.create("recipe-id", { text: "Hi", parentId: "gone" }, jules.id),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("remove", () => {
    const owner: UserMetadata = { id: luna.id, email: "luna@hexwhisk.app", role: "USER" };
    const other: UserMetadata = { id: jules.id, email: "jules@hexwhisk.app", role: "USER" };
    const admin: UserMetadata = { id: "admin-id", email: "admin@hexwhisk.app", role: "ADMIN" };

    beforeEach(() => {
      prismaMock.comment.findUnique.mockResolvedValue({ id: "comment-id", authorId: luna.id });
    });

    it("lets the author delete", async () => {
      await service.remove("comment-id", owner);
      expect(prismaMock.comment.delete).toHaveBeenCalledWith({ where: { id: "comment-id" } });
    });

    it("lets an admin delete", async () => {
      await service.remove("comment-id", admin);
      expect(prismaMock.comment.delete).toHaveBeenCalled();
    });

    it("forbids other users", async () => {
      await expect(service.remove("comment-id", other)).rejects.toThrow(ForbiddenException);
      expect(prismaMock.comment.delete).not.toHaveBeenCalled();
    });
  });

  it("likes and unlikes a comment", async () => {
    prismaMock.comment.findUnique.mockResolvedValue({ id: "comment-id", authorId: luna.id });
    prismaMock.commentLike.count.mockResolvedValueOnce(3).mockResolvedValueOnce(2);

    await expect(service.like("comment-id", jules.id)).resolves.toEqual({ isLiked: true, likeCount: 3 });
    await expect(service.unlike("comment-id", jules.id)).resolves.toEqual({ isLiked: false, likeCount: 2 });
  });
});
