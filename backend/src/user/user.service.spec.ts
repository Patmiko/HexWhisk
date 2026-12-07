import { ConflictException } from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { PrismaService } from "../prisma/prisma.service";
import { UserService } from "./user.service";

jest.mock("bcrypt", () => ({
  hashSync: jest.fn(() => "hashed-password"),
  compare: jest.fn(),
}));

const prismaMock = {
  user: { findUnique: jest.fn(), create: jest.fn() },
};

/** Pretends these handles already belong to someone; no account has the signup email yet. */
function takenHandles(...taken: string[]) {
  prismaMock.user.findUnique.mockImplementation(
    async ({ where }: { where: { email?: string; handle?: string } }) =>
      where.handle !== undefined && taken.includes(where.handle) ? { id: "someone" } : null,
  );
}

describe("UserService.createUser", () => {
  let service: UserService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [UserService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();
    service = module.get(UserService);
    prismaMock.user.create.mockImplementation(async ({ data }: { data: unknown }) => data);
    takenHandles();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  async function handleFor(email: string): Promise<string> {
    await service.createUser({ email, password: "password" });
    return prismaMock.user.create.mock.calls[0][0].data.handle;
  }

  it("creates an enabled, unverified USER with a hashed password and a handle", async () => {
    await service.createUser({ email: "mika.moon@hexwhisk.app", password: "secret", name: "Mika" });

    expect(prismaMock.user.create).toHaveBeenCalledWith({
      data: {
        email: "mika.moon@hexwhisk.app",
        handle: "mika.moon",
        password: "hashed-password",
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

  it("lowercases the email and drops characters handles can't contain", async () => {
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
    const handle = await handleFor(`${"a".repeat(40)}@hexwhisk.app`);
    expect(handle).toBe("a".repeat(26));
  });
});
