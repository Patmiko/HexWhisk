import { UnauthorizedException } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";

import type { AuthTokenService } from "./auth-token.service";
import { OptionalAuthGuard } from "./optional-auth.guard";

describe("OptionalAuthGuard", () => {
  const tokens = { authenticate: jest.fn() };
  const guard = new OptionalAuthGuard(tokens as unknown as AuthTokenService);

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
    expect(tokens.authenticate).not.toHaveBeenCalled();
  });

  it("puts the signed-in user on the request when the token is valid", async () => {
    const user = { id: "user-id", email: "mika@hexwhisk.app", role: "USER" };
    tokens.authenticate.mockResolvedValue(user);
    const request: Record<string, unknown> = { headers: { authorization: "Bearer good-token" } };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toEqual(user);
  });

  it("treats a refused token as anonymous instead of failing", async () => {
    tokens.authenticate.mockRejectedValue(new UnauthorizedException());
    const request: Record<string, unknown> = { headers: { authorization: "Bearer stale-token" } };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toBeUndefined();
  });

  it("ignores other authorization schemes", async () => {
    const request: Record<string, unknown> = { headers: { authorization: "Basic abc123" } };
    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(tokens.authenticate).not.toHaveBeenCalled();
  });
});
