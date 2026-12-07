import type { ExecutionContext } from "@nestjs/common";
import type { JwtService } from "@nestjs/jwt";

import { OptionalAuthGuard } from "./optional-auth.guard";

describe("OptionalAuthGuard", () => {
  const jwtService = { verifyAsync: jest.fn() };
  const guard = new OptionalAuthGuard(jwtService as unknown as JwtService);

  function contextFor(request: Record<string, unknown>): ExecutionContext {
    return {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
  }

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("lets anonymous visitors through without a user", async () => {
    const request: Record<string, unknown> = { headers: {} };
    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toBeUndefined();
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });

  it("puts the signed-in user on the request when the token is valid", async () => {
    const payload = { id: "user-id", email: "mika@hexwhisk.app", role: "USER" };
    jwtService.verifyAsync.mockResolvedValue(payload);
    const request: Record<string, unknown> = {
      headers: { authorization: "Bearer good-token" },
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toEqual(payload);
    expect(jwtService.verifyAsync).toHaveBeenCalledWith(
      "good-token",
      expect.objectContaining({ secret: process.env.JWTSECRET }),
    );
  });

  it("treats an invalid or expired token as anonymous instead of failing", async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error("jwt expired"));
    const request: Record<string, unknown> = {
      headers: { authorization: "Bearer stale-token" },
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toBeUndefined();
  });

  it("ignores other authorization schemes", async () => {
    const request: Record<string, unknown> = {
      headers: { authorization: "Basic abc123" },
    };
    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });
});
