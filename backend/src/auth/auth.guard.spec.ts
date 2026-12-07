import { UnauthorizedException } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import type { JwtService } from "@nestjs/jwt";

import { AuthGuard } from "./auth.guard";

describe("AuthGuard", () => {
  const jwtService = { verifyAsync: jest.fn() };
  const guard = new AuthGuard(jwtService as unknown as JwtService);

  function contextFor(request: Record<string, unknown>): ExecutionContext {
    return {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
  }

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("puts the signed-in user on the request when the token is valid", async () => {
    const payload = { id: "user-id", email: "mika@hexwhisk.app", role: "USER" };
    jwtService.verifyAsync.mockResolvedValue(payload);
    const request: Record<string, unknown> = {
      headers: { authorization: "Bearer good-token" },
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toEqual(payload);
    expect(jwtService.verifyAsync).toHaveBeenCalledWith("good-token", {
      secret: process.env.JWTSECRET,
    });
  });

  it("rejects a request without a token", async () => {
    await expect(guard.canActivate(contextFor({ headers: {} }))).rejects.toThrow(
      UnauthorizedException,
    );
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });

  it("rejects other authorization schemes", async () => {
    await expect(
      guard.canActivate(contextFor({ headers: { authorization: "Basic abc123" } })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it("rejects an invalid or expired token", async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error("jwt expired"));
    await expect(
      guard.canActivate(contextFor({ headers: { authorization: "Bearer stale-token" } })),
    ).rejects.toThrow(UnauthorizedException);
  });
});
