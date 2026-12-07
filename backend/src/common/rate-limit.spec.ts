import { HttpException, HttpStatus } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";

import { RATE_LIMIT_KEY, RateLimit, RateLimitGuard } from "./rate-limit";

class TestController {
  @RateLimit(2, 60_000)
  limited(): void {}

  unlimited(): void {}
}

describe("RateLimitGuard", () => {
  let guard: RateLimitGuard;
  const setHeader = jest.fn();

  function contextFor(handler: () => void, ip = "1.2.3.4"): ExecutionContext {
    return {
      getHandler: () => handler,
      getClass: () => TestController,
      switchToHttp: () => ({
        getRequest: () => ({ ip }),
        getResponse: () => ({ setHeader }),
      }),
    } as unknown as ExecutionContext;
  }

  const limited = TestController.prototype.limited;
  const unlimited = TestController.prototype.unlimited;

  beforeEach(() => {
    guard = new RateLimitGuard(new Reflector());
    delete process.env.RATE_LIMIT_DISABLED;
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("stores the limit on the endpoint", () => {
    expect(Reflect.getMetadata(RATE_LIMIT_KEY, limited)).toEqual({ limit: 2, windowMs: 60_000 });
  });

  it("allows requests up to the limit, then answers 429 with Retry-After", () => {
    expect(guard.canActivate(contextFor(limited))).toBe(true);
    expect(guard.canActivate(contextFor(limited))).toBe(true);

    let thrown: unknown;
    try {
      guard.canActivate(contextFor(limited));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(HttpException);
    expect((thrown as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(setHeader).toHaveBeenCalledWith("Retry-After", "60");
  });

  it("starts a new window after the time passes", () => {
    guard.canActivate(contextFor(limited));
    guard.canActivate(contextFor(limited));
    jest.advanceTimersByTime(60_000);
    expect(guard.canActivate(contextFor(limited))).toBe(true);
  });

  it("counts each client IP separately", () => {
    guard.canActivate(contextFor(limited, "1.1.1.1"));
    guard.canActivate(contextFor(limited, "1.1.1.1"));
    expect(guard.canActivate(contextFor(limited, "2.2.2.2"))).toBe(true);
  });

  it("ignores endpoints without a limit", () => {
    for (let index = 0; index < 5; index++) {
      expect(guard.canActivate(contextFor(unlimited))).toBe(true);
    }
  });

  it("can be turned off with RATE_LIMIT_DISABLED", () => {
    process.env.RATE_LIMIT_DISABLED = "true";
    for (let index = 0; index < 5; index++) {
      expect(guard.canActivate(contextFor(limited))).toBe(true);
    }
  });
});
