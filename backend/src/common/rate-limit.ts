import type { Request, Response } from "express";

import {
  applyDecorators,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
  UseGuards,
} from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";

export const RATE_LIMIT_KEY = "hexwhisk:rate-limit";

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

const MAX_TRACKED_KEYS = 10_000;

/**
 * Counts requests per client IP and endpoint in fixed windows, in memory.
 * Set RATE_LIMIT_DISABLED=true to turn it off (the e2e tests do).
 * Behind a reverse proxy, enable Express "trust proxy" so `request.ip` is the client's address.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (process.env.RATE_LIMIT_DISABLED === "true") {
      return true;
    }
    const options = this.reflector.get<RateLimitOptions | undefined>(
      RATE_LIMIT_KEY,
      context.getHandler(),
    );
    if (options === undefined) {
      return true;
    }

    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const key = `${context.getClass().name}.${context.getHandler().name}:${request.ip ?? "unknown"}`;
    const now = Date.now();
    const entry = this.hits.get(key);

    if (entry === undefined || entry.resetAt <= now) {
      this.prune(now);
      this.hits.set(key, { count: 1, resetAt: now + options.windowMs });
      return true;
    }
    if (entry.count >= options.limit) {
      const retryAfterSeconds = Math.ceil((entry.resetAt - now) / 1000);
      http.getResponse<Response>().setHeader("Retry-After", String(retryAfterSeconds));
      throw new HttpException(
        "Too many requests. Try again later.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    entry.count += 1;
    return true;
  }

  private prune(now: number): void {
    if (this.hits.size < MAX_TRACKED_KEYS) {
      return;
    }
    for (const [key, entry] of this.hits) {
      if (entry.resetAt <= now) {
        this.hits.delete(key);
      }
    }
  }
}

/** Allows `limit` requests per client IP to this endpoint in each `windowMs`. */
export function RateLimit(limit: number, windowMs: number) {
  return applyDecorators(
    SetMetadata(RATE_LIMIT_KEY, { limit, windowMs } satisfies RateLimitOptions),
    UseGuards(RateLimitGuard),
  );
}

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
