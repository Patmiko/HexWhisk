import * as bcrypt from "bcrypt";

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { MediaService } from "../media/media.service";
import { PrismaService } from "../prisma/prisma.service";
import { ProfilesService } from "./profiles.service";

const prismaMock = {
  user: { findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() },
  recipeMedia: { findMany: jest.fn() },
  commentImage: { findMany: jest.fn() },
  follow: { upsert: jest.fn(), deleteMany: jest.fn(), findUnique: jest.fn(), count: jest.fn(), findMany: jest.fn() },
  recipeLike: { findMany: jest.fn() },
  comment: { findMany: jest.fn() },
};
const mediaMock = { saveImage: jest.fn(), deleteFile: jest.fn(), deleteFiles: jest.fn() };

const viewer = { id: "viewer", email: "viewer@hexwhisk.app", role: "USER" as const };

const mikaRow = {
  id: "mika-id",
  name: "Mika Moon",
  handle: "mikamoon",
  avatarUrl: null,
  email: "mika@hexwhisk.app",
  bio: "Spicy recipes.",
  location: "Tokyo, JP",
  isPublic: true,
  _count: { recipes: 2, followers: 5, following: 1 },
};
const privateMikaRow = { ...mikaRow, isPublic: false };

describe("ProfilesService", () => {
  let service: ProfilesService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ProfilesService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: MediaService, useValue: mediaMock },
      ],
    }).compile();
    service = module.get(ProfilesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("returns your profile in the app's CreatorProfile shape, with email", async () => {
    prismaMock.user.findUnique.mockResolvedValue(mikaRow);
    await expect(service.findMine("mika-id")).resolves.toEqual({
      creator: { id: "mika-id", name: "Mika Moon", handle: "mikamoon", avatarUrl: null },
      isPublic: true,
      email: "mika@hexwhisk.app",
      location: "Tokyo, JP",
      bio: "Spicy recipes.",
      recipeCount: 2,
      followerCount: 5,
      followingCount: 1,
    });
  });

  it("hides the email on someone else's profile and says whether you follow them", async () => {
    prismaMock.user.findUnique.mockResolvedValue(mikaRow);
    prismaMock.follow.findUnique.mockResolvedValue({ followerId: "viewer", followingId: "mika-id" });

    const profile = await service.findByHandle("MikaMoon", viewer);

    expect(prismaMock.user.findUnique.mock.calls[0][0].where).toEqual({ handle: "mikamoon" });
    expect(profile.email).toBeUndefined();
    expect(profile.isFollowing).toBe(true);
  });

  describe("private profiles", () => {
    it("shows only name, handle and avatar to other people and guests", async () => {
      prismaMock.user.findUnique.mockResolvedValue(privateMikaRow);
      const limited = {
        creator: { id: "mika-id", name: "Mika Moon", handle: "mikamoon", avatarUrl: null },
        isPublic: false,
      };

      await expect(service.findByHandle("mikamoon", viewer)).resolves.toEqual(limited);
      await expect(service.findByHandle("mikamoon")).resolves.toEqual(limited);
      expect(prismaMock.follow.findUnique).not.toHaveBeenCalled();
    });

    it("shows everything to the owner and to staff", async () => {
      prismaMock.user.findUnique.mockResolvedValue(privateMikaRow);
      prismaMock.follow.findUnique.mockResolvedValue(null);
      const owner = { id: "mika-id", email: "mika@hexwhisk.app", role: "USER" as const };
      const moderator = { id: "mod-id", email: "mod@hexwhisk.app", role: "MODERATOR" as const };

      await expect(service.findByHandle("mikamoon", owner)).resolves.toMatchObject({
        isPublic: false,
        bio: "Spicy recipes.",
        recipeCount: 2,
      });
      await expect(service.findByHandle("mikamoon", moderator)).resolves.toMatchObject({
        followerCount: 5,
      });
    });

    it("saves a visibility change", async () => {
      prismaMock.user.findUnique
        .mockResolvedValueOnce({ id: "mika-id", avatarUrl: null })
        .mockResolvedValueOnce(privateMikaRow);

      const profile = await service.updateMine("mika-id", { isPublic: false });

      expect(prismaMock.user.update.mock.calls[0][0].data).toMatchObject({ isPublic: false });
      expect(profile.isPublic).toBe(false);
    });
  });

  it("throws for an unknown handle", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await expect(service.findByHandle("nobody")).rejects.toThrow(NotFoundException);
  });

  describe("updateMine", () => {
    it("rejects a handle someone else has", async () => {
      prismaMock.user.findUnique
        .mockResolvedValueOnce({ id: "mika-id", avatarUrl: null })
        .mockResolvedValueOnce({ id: "someone-else" });
      await expect(service.updateMine("mika-id", { handle: "taken" })).rejects.toThrow(
        ConflictException,
      );
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it("rejects reserved handles", async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce({ id: "mika-id", avatarUrl: null });
      await expect(service.updateMine("mika-id", { handle: "me" })).rejects.toThrow(
        BadRequestException,
      );
    });

    it("stores a new avatar and removes the old one", async () => {
      prismaMock.user.findUnique
        .mockResolvedValueOnce({ id: "mika-id", avatarUrl: "/media/avatars/old.png" })
        .mockResolvedValueOnce(mikaRow);
      mediaMock.saveImage.mockResolvedValue("/media/avatars/new.png");
      const avatar = { mimetype: "image/png", buffer: Buffer.from("x") } as Express.Multer.File;

      await service.updateMine("mika-id", { bio: "New bio" }, avatar);

      expect(prismaMock.user.update.mock.calls[0][0].data).toMatchObject({
        bio: "New bio",
        avatarUrl: "/media/avatars/new.png",
      });
      expect(mediaMock.deleteFile).toHaveBeenCalledWith("/media/avatars/old.png");
    });
  });

  describe("removeAvatar", () => {
    it("clears the avatar and deletes the file", async () => {
      prismaMock.user.findUnique
        .mockResolvedValueOnce({ avatarUrl: "/media/avatars/old.png" })
        .mockResolvedValueOnce(mikaRow);

      await service.removeAvatar("mika-id");

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: "mika-id" },
        data: { avatarUrl: null },
      });
      expect(mediaMock.deleteFile).toHaveBeenCalledWith("/media/avatars/old.png");
    });

    it("does nothing when there is no avatar", async () => {
      prismaMock.user.findUnique
        .mockResolvedValueOnce({ avatarUrl: null })
        .mockResolvedValueOnce(mikaRow);

      await service.removeAvatar("mika-id");

      expect(prismaMock.user.update).not.toHaveBeenCalled();
      expect(mediaMock.deleteFile).not.toHaveBeenCalled();
    });

    it("throws for a missing user", async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce(null);
      await expect(service.removeAvatar("gone")).rejects.toThrow(NotFoundException);
    });
  });

  describe("follow", () => {
    it("follows another cook", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: "mika-id", isPublic: true });
      prismaMock.follow.count.mockResolvedValue(6);
      await expect(service.follow("viewer", "mikamoon")).resolves.toEqual({
        isFollowing: true,
        followerCount: 6,
      });
    });

    it("refuses to follow yourself", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: "mika-id", isPublic: true });
      await expect(service.follow("mika-id", "mikamoon")).rejects.toThrow(BadRequestException);
    });

    it("refuses to follow a private profile but still lets you unfollow it", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: "mika-id", isPublic: false });
      prismaMock.follow.count.mockResolvedValue(4);

      await expect(service.follow("viewer", "mikamoon")).rejects.toThrow(ForbiddenException);
      expect(prismaMock.follow.upsert).not.toHaveBeenCalled();
      await expect(service.unfollow("viewer", "mikamoon")).resolves.toEqual({
        isFollowing: false,
        followerCount: 4,
      });
    });
  });

  describe("deleteMine", () => {
    const passwordHash = bcrypt.hashSync("correct horse", 4);

    it("refuses a wrong password and keeps the account", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ password: passwordHash, avatarUrl: null });

      await expect(service.deleteMine("mika-id", "wrong")).rejects.toThrow(ForbiddenException);
      expect(prismaMock.user.delete).not.toHaveBeenCalled();
      expect(mediaMock.deleteFiles).not.toHaveBeenCalled();
    });

    it("deletes the account, then the avatar, recipe media and comment images", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        password: passwordHash,
        avatarUrl: "/media/avatars/a.png",
      });
      prismaMock.recipeMedia.findMany.mockResolvedValue([
        { url: "/media/recipes/v.mp4", thumbnailUrl: "/media/recipes/t.jpg" },
      ]);
      prismaMock.commentImage.findMany.mockResolvedValue([{ url: "/media/comments/c.png" }]);

      await service.deleteMine("mika-id", "correct horse");

      expect(prismaMock.user.delete).toHaveBeenCalledWith({ where: { id: "mika-id" } });
      expect(mediaMock.deleteFiles).toHaveBeenCalledWith([
        "/media/avatars/a.png",
        "/media/recipes/v.mp4",
        "/media/recipes/t.jpg",
        "/media/comments/c.png",
      ]);
    });

    it("throws for a missing user", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      await expect(service.deleteMine("gone", "x")).rejects.toThrow(NotFoundException);
    });
  });

  it("merges likes, comments and follows into one feed, newest first", async () => {
    const user = { id: "luna-id", name: "Luna Chen", handle: "lunachen", avatarUrl: null };
    const recipe = { id: "recipe-id", title: "Midnight miso noodles" };
    prismaMock.recipeLike.findMany.mockResolvedValue([
      { userId: "luna-id", recipeId: "recipe-id", createdAt: new Date("2026-12-01T10:00:00Z"), user, recipe },
    ]);
    prismaMock.comment.findMany.mockResolvedValue([
      { id: "c1", createdAt: new Date("2026-12-03T10:00:00Z"), author: user, recipe },
    ]);
    prismaMock.follow.findMany.mockResolvedValue([
      { followerId: "luna-id", createdAt: new Date("2026-12-02T10:00:00Z"), follower: user },
    ]);

    const feed = await service.activity("mika-id");

    expect(feed.map((item) => item.message)).toEqual([
      "Luna Chen commented on your Midnight miso noodles",
      "Luna Chen started following you",
      "Luna Chen liked your Midnight miso noodles",
    ]);
  });
});
