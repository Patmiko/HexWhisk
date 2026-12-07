import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

import type { PrismaService } from "../prisma/prisma.service";
import {
  ACCESS_AUDIENCE,
  AuthTokenService,
  bearerToken,
  EMAIL_VERIFICATION_AUDIENCE,
  PASSWORD_RESET_AUDIENCE,
} from "./auth-token.service";

const account = {
  id: "user-id",
  email: "mika@hexwhisk.app",
  role: "USER" as const,
  isEnabled: true,
  isVerified: true,
  tokenVersion: 3,
};

describe("AuthTokenService", () => {
  const jwt = new JwtService({ secret: "test-secret" });
  const prisma = { user: { findUnique: jest.fn() } };
  const service = new AuthTokenService(jwt, prisma as unknown as PrismaService);

  beforeEach(() => {
    prisma.user.findUnique.mockResolvedValue(account);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("authenticate", () => {
    it("returns the account's current id, email and role", async () => {
      const token = await service.signAccess(account);
      prisma.user.findUnique.mockResolvedValue({ ...account, role: "MODERATOR" });

      await expect(service.authenticate(token)).resolves.toEqual({
        id: "user-id",
        email: "mika@hexwhisk.app",
        role: "MODERATOR",
      });
      expect(prisma.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "user-id" } }),
      );
    });

    it.each([
      ["the account is gone", null],
      ["the account is disabled", { ...account, isEnabled: false }],
      ["the email is not verified", { ...account, isVerified: false }],
      ["the password changed since login", { ...account, tokenVersion: 4 }],
    ])("rejects the token when %s", async (_case, stored) => {
      const token = await service.signAccess(account);
      prisma.user.findUnique.mockResolvedValue(stored);
      await expect(service.authenticate(token)).rejects.toThrow(UnauthorizedException);
    });

    it("rejects email verification and password reset tokens", async () => {
      const verification = await service.signEmailVerification(account);
      const reset = await service.signPasswordReset(account);

      await expect(service.authenticate(verification)).rejects.toThrow(UnauthorizedException);
      await expect(service.authenticate(reset)).rejects.toThrow(UnauthorizedException);
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });

    it("rejects tokens without an id or version, signed with another secret, or expired", async () => {
      const noId = await jwt.signAsync({ email: account.email, role: "ADMIN", ver: 0 }, { audience: ACCESS_AUDIENCE });
      const noVersion = await jwt.signAsync({ id: account.id }, { audience: ACCESS_AUDIENCE });
      const otherSecret = await new JwtService({ secret: "other" }).signAsync(
        { id: account.id, ver: 3 },
        { audience: ACCESS_AUDIENCE },
      );
      const expired = await jwt.signAsync({ id: account.id, ver: 3 }, { audience: ACCESS_AUDIENCE, expiresIn: -10 });

      for (const token of [noId, noVersion, otherSecret, expired, "not-a-token"]) {
        await expect(service.authenticate(token)).rejects.toThrow(UnauthorizedException);
      }
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });
  });

  describe("email verification tokens", () => {
    it("round-trips the user id", async () => {
      const token = await service.signEmailVerification(account);
      await expect(service.verifyEmailVerification(token)).resolves.toBe("user-id");
    });

    it("rejects access and reset tokens", async () => {
      const access = await service.signAccess(account);
      const reset = await service.signPasswordReset(account);
      await expect(service.verifyEmailVerification(access)).rejects.toThrow(BadRequestException);
      await expect(service.verifyEmailVerification(reset)).rejects.toThrow(BadRequestException);
    });

    it("rejects a token without a subject", async () => {
      const token = await jwt.signAsync({}, { audience: EMAIL_VERIFICATION_AUDIENCE });
      await expect(service.verifyEmailVerification(token)).rejects.toThrow(BadRequestException);
    });
  });

  describe("password reset tokens", () => {
    it("round-trips the user id and token version", async () => {
      const token = await service.signPasswordReset(account);
      await expect(service.verifyPasswordReset(token)).resolves.toEqual({
        userId: "user-id",
        tokenVersion: 3,
      });
    });

    it("rejects access and verification tokens", async () => {
      const access = await service.signAccess(account);
      const verification = await service.signEmailVerification(account);
      await expect(service.verifyPasswordReset(access)).rejects.toThrow(BadRequestException);
      await expect(service.verifyPasswordReset(verification)).rejects.toThrow(BadRequestException);
    });

    it("rejects a token without a version", async () => {
      const token = await jwt.signAsync({ sub: "user-id" }, { audience: PASSWORD_RESET_AUDIENCE });
      await expect(service.verifyPasswordReset(token)).rejects.toThrow(BadRequestException);
    });
  });

  it("reads bearer tokens from the Authorization header", () => {
    expect(bearerToken("Bearer abc")).toBe("abc");
    expect(bearerToken("Bearer ")).toBeUndefined();
    expect(bearerToken("Basic abc")).toBeUndefined();
    expect(bearerToken(undefined)).toBeUndefined();
  });
});
