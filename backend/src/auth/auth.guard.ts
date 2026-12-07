import type { Request } from "express";

import { Injectable, UnauthorizedException } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";

import { AuthTokenService, bearerToken } from "./auth-token.service";
import type { RequestWithUser } from "./dto/request-with-user.dto";

/** Requires a valid access token for an enabled, verified account. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly tokens: AuthTokenService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & RequestWithUser>();
    const token = bearerToken(request.headers.authorization);
    if (token === undefined) {
      throw new UnauthorizedException();
    }
    request.user = await this.tokens.authenticate(token);
    return true;
  }
}
