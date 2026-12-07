import type { Request } from "express";

import { Injectable } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";

import { AuthTokenService, bearerToken } from "./auth-token.service";
import type { RequestWithUser } from "./dto/request-with-user.dto";

/**
 * Lets everyone through, but reads the access token when one is sent,
 * so public endpoints can add per-user fields such as `isLiked` and `isSaved`.
 * Any token that would fail `AuthGuard` is treated as no token.
 */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly tokens: AuthTokenService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & RequestWithUser>();
    const token = bearerToken(request.headers.authorization);
    request.user = undefined;
    if (token === undefined) {
      return true;
    }
    try {
      request.user = await this.tokens.authenticate(token);
    } catch {
      request.user = undefined;
    }
    return true;
  }
}
