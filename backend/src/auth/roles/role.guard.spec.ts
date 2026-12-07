import type { ExecutionContext } from "@nestjs/common";
import type { Reflector } from "@nestjs/core";
import type { Role } from "@prisma/client";

import { RoleGuard } from "./role.guard";

describe("RoleGuard", () => {
  const reflector = { getAllAndOverride: jest.fn() };
  const guard = new RoleGuard(reflector as unknown as Reflector);

  function contextFor(user?: { role: Role }): ExecutionContext {
    return {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    } as unknown as ExecutionContext;
  }

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("allows everyone when the endpoint has no @Roles", () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(contextFor({ role: "USER" }))).toBe(true);
  });

  it("allows everyone when @Roles is empty", () => {
    reflector.getAllAndOverride.mockReturnValue([]);
    expect(guard.canActivate(contextFor({ role: "USER" }))).toBe(true);
  });

  it("allows a user with one of the required roles", () => {
    reflector.getAllAndOverride.mockReturnValue(["ADMIN", "MODERATOR"]);
    expect(guard.canActivate(contextFor({ role: "MODERATOR" }))).toBe(true);
  });

  it("blocks a user without the required role", () => {
    reflector.getAllAndOverride.mockReturnValue(["ADMIN"]);
    expect(guard.canActivate(contextFor({ role: "MODERATOR" }))).toBe(false);
  });

  it("blocks a request without a signed-in user", () => {
    reflector.getAllAndOverride.mockReturnValue(["ADMIN"]);
    expect(guard.canActivate(contextFor())).toBe(false);
  });
});
