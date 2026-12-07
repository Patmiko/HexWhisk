import type { User } from "@prisma/client";

import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

import { PrismaService } from "../prisma/prisma.service";
import type { UserMetadata } from "../user/dto/user-metadata";

export const ACCESS_AUDIENCE = "hexwhisk:access";
export const EMAIL_VERIFICATION_AUDIENCE = "hexwhisk:email-verification";
export const PASSWORD_RESET_AUDIENCE = "hexwhisk:password-reset";

const INVALID_LINK = "This link is invalid or has expired";

type TokenUser = Pick<User, "id" | "email" | "role" | "tokenVersion">;

export interface PasswordResetClaims {
  userId: string;
  tokenVersion: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Signs and checks every token the API issues. Each kind has its own audience, so an email link
 * can never be used to log in and a login token can never reset a password.
 */
@Injectable()
export class AuthTokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async signAccess(user: TokenUser): Promise<string> {
    return this.jwt.signAsync(
      { id: user.id, email: user.email, role: user.role, ver: user.tokenVersion },
      { audience: ACCESS_AUDIENCE, expiresIn: "1h" },
    );
  }

  async signEmailVerification(user: Pick<User, "id">): Promise<string> {
    return this.jwt.signAsync(
      { sub: user.id },
      { audience: EMAIL_VERIFICATION_AUDIENCE, expiresIn: "24h" },
    );
  }

  async signPasswordReset(user: Pick<User, "id" | "tokenVersion">): Promise<string> {
    return this.jwt.signAsync(
      { sub: user.id, ver: user.tokenVersion },
      { audience: PASSWORD_RESET_AUDIENCE, expiresIn: "15m" },
    );
  }

  /**
   * Checks an access token and the account behind it. The account is read on every request,
   * so a disabled user, a changed role or a password change takes effect immediately.
   */
  async authenticate(token: string): Promise<UserMetadata> {
    const payload = await this.verify(token, ACCESS_AUDIENCE, () => new UnauthorizedException());
    if (typeof payload.id !== "string" || typeof payload.ver !== "number") {
      throw new UnauthorizedException();
    }
    const user = await this.prisma.user.findUnique({
      where: { id: payload.id },
      select: { id: true, email: true, role: true, isEnabled: true, isVerified: true, tokenVersion: true },
    });
    if (
      user === null ||
      !user.isEnabled ||
      !user.isVerified ||
      user.tokenVersion !== payload.ver
    ) {
      throw new UnauthorizedException();
    }
    return { id: user.id, email: user.email, role: user.role };
  }

  async verifyEmailVerification(token: string): Promise<string> {
    const payload = await this.verify(
      token,
      EMAIL_VERIFICATION_AUDIENCE,
      () => new BadRequestException(INVALID_LINK),
    );
    if (typeof payload.sub !== "string") {
      throw new BadRequestException(INVALID_LINK);
    }
    return payload.sub;
  }

  async verifyPasswordReset(token: string): Promise<PasswordResetClaims> {
    const payload = await this.verify(
      token,
      PASSWORD_RESET_AUDIENCE,
      () => new BadRequestException(INVALID_LINK),
    );
    if (typeof payload.sub !== "string" || typeof payload.ver !== "number") {
      throw new BadRequestException(INVALID_LINK);
    }
    return { userId: payload.sub, tokenVersion: payload.ver };
  }

  private async verify(
    token: string,
    audience: string,
    failure: () => Error,
  ): Promise<Record<string, unknown>> {
    try {
      const payload: unknown = await this.jwt.verifyAsync(token, { audience });
      if (!isRecord(payload)) {
        throw failure();
      }
      return payload;
    } catch {
      throw failure();
    }
  }
}

/** The token from an `Authorization: Bearer <token>` header, if there is one. */
export function bearerToken(authorization: string | undefined): string | undefined {
  const [type, token] = authorization?.split(" ") ?? [];
  return type === "Bearer" && token !== undefined && token.length > 0 ? token : undefined;
}
