import { UnauthorizedException } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";

import type { AuthTokenService } from "./auth-token.service";
import { AuthGuard } from "./auth.guard";

describe("AuthGuard", () => {
  const tokens = { authenticate: jest.fn() };
  const guard = new AuthGuard(tokens as unknown as AuthTokenService);

  function contextFor(request: Record<string, unknown>): ExecutionContext {
    return {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
  }

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("puts the signed-in user on the request when the token is valid", async () => {
    const user = { id: "user-id", email: "mika@hexwhisk.app", role: "USER" };
    tokens.authenticate.mockResolvedValue(user);
    const request: Record<string, unknown> = { headers: { authorization: "Bearer good-token" } };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toEqual(user);
    expect(tokens.authenticate).toHaveBeenCalledWith("good-token");
  });

  it("rejects a request without a token", async () => {
    await expect(guard.canActivate(contextFor({ headers: {} }))).rejects.toThrow(
      UnauthorizedException,
    );
    expect(tokens.authenticate).not.toHaveBeenCalled();
  });

  it("rejects other authorization schemes", async () => {
    await expect(
      guard.canActivate(contextFor({ headers: { authorization: "Basic abc123" } })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it("rejects a token the token service refuses", async () => {
    tokens.authenticate.mockRejectedValue(new UnauthorizedException());
    await expect(
      guard.canActivate(contextFor({ headers: { authorization: "Bearer stale-token" } })),
    ).rejects.toThrow(UnauthorizedException);
  });
});
