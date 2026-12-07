import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { PrismaService } from "../prisma/prisma.service";
import type { UserMetadata } from "./dto/user-metadata";
import { normalizeEmail, UserService } from "./user.service";

jest.mock("bcrypt", () => ({
  hash: jest.fn(async (password: string) => `hashed:${password}`),
  compare: jest.fn(),
}));

const prismaMock = {
  user: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
};

const admin: UserMetadata = { id: "admin-id", email: "admin@hexwhisk.app", role: "ADMIN" };
const moderator: UserMetadata = { id: "mod-id", email: "mod@hexwhisk.app", role: "MODERATOR" };

function storedUser(overrides: Record<string, unknown> = {}) {
  return { id: "target-id", email: "luna@hexwhisk.app", role: "USER", ...overrides };
}

/** Pretends these handles already belong to someone; no account has the signup email yet. */
function takenHandles(...taken: string[]) {
  prismaMock.user.findUnique.mockImplementation(
    async ({ where }: { where: { email?: string; handle?: string } }) =>
      where.handle !== undefined && taken.includes(where.handle) ? { id: "someone" } : null,
  );
}

describe("UserService", () => {
  let service: UserService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [UserService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();
    service = module.get(UserService);
    prismaMock.user.findUnique.mockReset();
    prismaMock.user.create.mockImplementation(async ({ data }: { data: unknown }) => data);
    takenHandles();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("normalizes emails", () => {
    expect(normalizeEmail("  Mika.Moon@HexWhisk.App ")).toBe("mika.moon@hexwhisk.app");
  });

  it("looks emails up case-insensitively", async () => {
    await service.findOne(" Mika@HexWhisk.app");
    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({ where: { email: "mika@hexwhisk.app" } });
  });

  describe("createUser", () => {
    async function handleFor(email: string): Promise<string> {
      await service.createUser({ email, password: "password" });
      return prismaMock.user.create.mock.calls[0][0].data.handle;
    }

    it("creates an enabled, unverified USER with a hashed password and a handle", async () => {
      await service.createUser({ email: "Mika.Moon@HexWhisk.app", password: "secret123", name: "Mika" });

      expect(prismaMock.user.create).toHaveBeenCalledWith({
        data: {
          email: "mika.moon@hexwhisk.app",
          handle: "mika.moon",
          password: "hashed:secret123",
          name: "Mika",
          bio: "",
          isEnabled: true,
          role: "USER",
        },
      });
    });

    it("rejects an email that is already registered", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: "existing" });
      await expect(service.createUser({ email: "mika@hexwhisk.app", password: "x" })).rejects.toThrow(
        ConflictException,
      );
      expect(prismaMock.user.create).not.toHaveBeenCalled();
    });

    it("drops characters handles can't contain", async () => {
      await expect(handleFor("Mika+Test!@hexwhisk.app")).resolves.toBe("mikatest");
    });

    it("adds a number when the handle is taken", async () => {
      takenHandles("mika", "mika2");
      await expect(handleFor("mika@hexwhisk.app")).resolves.toBe("mika3");
    });

    it("pads handles that would be shorter than 3 characters", async () => {
      await expect(handleFor("ab@hexwhisk.app")).resolves.toBe("cookab");
    });

    it("never gives out a reserved handle", async () => {
      await expect(handleFor("admin@hexwhisk.app")).resolves.toBe("admin2");
    });

    it("keeps handles within 26 characters so a number can still be added", async () => {
      await expect(handleFor(`${"a".repeat(40)}@hexwhisk.app`)).resolves.toBe("a".repeat(26));
    });
  });

  it("replaces an unverified account's password and invalidates its old links", async () => {
    await service.replaceUnverifiedAccount("target-id", {
      email: "luna@hexwhisk.app",
      password: "new-password",
      name: "Luna",
    });
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "target-id", isVerified: false },
      data: {
        password: "hashed:new-password",
        name: "Luna",
        bio: undefined,
        tokenVersion: { increment: 1 },
      },
    });
  });

  it("marks an account verified and reports whether it existed", async () => {
    prismaMock.user.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    await expect(service.markVerified("target-id")).resolves.toBe(true);
    await expect(service.markVerified("gone")).resolves.toBe(false);
    expect(prismaMock.user.updateMany).toHaveBeenCalledWith({
      where: { id: "target-id" },
      data: { isVerified: true },
    });
  });

  it("changes only the password, verification and token version", async () => {
    await service.changePassword("target-id", "new-password");
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "target-id" },
      data: { password: "hashed:new-password", isVerified: true, tokenVersion: { increment: 1 } },
    });
  });

  describe("disableUser", () => {
    it("lets a moderator disable a normal user and ends their sessions", async () => {
      prismaMock.user.findUnique.mockResolvedValue(storedUser());
      await service.disableUser(moderator, "Luna@HexWhisk.app");
      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({ where: { email: "luna@hexwhisk.app" } });
      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: "target-id" },
        data: { isEnabled: false, tokenVersion: { increment: 1 } },
      });
    });

    it("lets an admin disable a moderator", async () => {
      prismaMock.user.findUnique.mockResolvedValue(storedUser({ role: "MODERATOR" }));
      await service.disableUser(admin, "mod2@hexwhisk.app");
      expect(prismaMock.user.update).toHaveBeenCalled();
    });

    it.each([
      ["a moderator disabling an admin", moderator, storedUser({ role: "ADMIN" }), ForbiddenException],
      ["an admin disabling an admin", admin, storedUser({ id: "admin2", role: "ADMIN" }), ForbiddenException],
      ["a moderator disabling a moderator", moderator, storedUser({ role: "MODERATOR" }), ForbiddenException],
      ["anyone disabling themselves", moderator, storedUser({ id: moderator.id, role: "MODERATOR" }), BadRequestException],
    ])("refuses %s", async (_case, actor, target, error) => {
      prismaMock.user.findUnique.mockResolvedValue(target);
      await expect(service.disableUser(actor, target.email)).rejects.toThrow(error);
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it("throws for an unknown email", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      await expect(service.disableUser(admin, "nobody@hexwhisk.app")).rejects.toThrow(NotFoundException);
    });
  });

  it("enables an account by changing only isEnabled", async () => {
    prismaMock.user.findUnique.mockResolvedValue(storedUser());
    await service.enableUser("luna@hexwhisk.app");
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "target-id" },
      data: { isEnabled: true },
    });
  });

  it("updates only the profile fields that were sent", async () => {
    prismaMock.user.findUnique.mockResolvedValue(storedUser());
    prismaMock.user.update.mockResolvedValue({ email: "luna@hexwhisk.app", name: "Luna", bio: null });

    await expect(service.updateUserData("luna@hexwhisk.app", undefined, "Luna")).resolves.toEqual({
      email: "luna@hexwhisk.app",
      name: "Luna",
      bio: null,
    });
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: "target-id" },
      data: { bio: undefined, name: "Luna" },
      select: { email: true, name: true, bio: true },
    });
  });
});
