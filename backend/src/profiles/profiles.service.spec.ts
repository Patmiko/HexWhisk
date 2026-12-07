import { BadRequestException, ConflictException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { MediaService } from "../media/media.service";
import { PrismaService } from "../prisma/prisma.service";
import { ProfilesService } from "./profiles.service";

const prismaMock = {
  user: { findUnique: jest.fn(), update: jest.fn() },
  follow: { upsert: jest.fn(), deleteMany: jest.fn(), findUnique: jest.fn(), count: jest.fn(), findMany: jest.fn() },
  recipeLike: { findMany: jest.fn() },
  comment: { findMany: jest.fn() },
};
const mediaMock = { saveImage: jest.fn(), deleteFile: jest.fn() };

const mikaRow = {
  id: "mika-id",
  name: "Mika Moon",
  handle: "mikamoon",
  avatarUrl: null,
  email: "mika@hexwhisk.app",
  bio: "Spicy recipes.",
  location: "Tokyo, JP",
  _count: { recipes: 2, followers: 5, following: 1 },
};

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

    const profile = await service.findByHandle("MikaMoon", "viewer");

    expect(prismaMock.user.findUnique.mock.calls[0][0].where).toEqual({ handle: "mikamoon" });
    expect(profile.email).toBeUndefined();
    expect(profile.isFollowing).toBe(true);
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
      prismaMock.user.findUnique.mockResolvedValue({ id: "mika-id" });
      prismaMock.follow.count.mockResolvedValue(6);
      await expect(service.follow("viewer", "mikamoon")).resolves.toEqual({
        isFollowing: true,
        followerCount: 6,
      });
    });

    it("refuses to follow yourself", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: "mika-id" });
      await expect(service.follow("mika-id", "mikamoon")).rejects.toThrow(BadRequestException);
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
