import { Injectable } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

import type { UserMetadata } from "../user/dto/user-metadata";
import type { RequestWithUser } from "./dto/request-with-user.dto";

/**
 * Lets everyone through, but reads the access token when one is sent,
 * so public endpoints can add per-user fields such as `isLiked` and `isSaved`.
 * An invalid or expired token is treated as no token.
 */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: RequestWithUser = context.switchToHttp().getRequest();
    const [type, token] = request.headers.authorization?.split(" ") ?? [];
    if (type !== "Bearer" || token === undefined) {
      return true;
    }
    try {
      request.user = await this.jwtService.verifyAsync<UserMetadata>(token, {
        secret: process.env.JWTSECRET,
      });
    } catch {
      request.user = undefined;
    }
    return true;
  }
}
