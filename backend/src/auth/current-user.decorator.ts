import { createParamDecorator } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";

import type { UserMetadata } from "../user/dto/user-metadata";
import type { RequestWithUser } from "./dto/request-with-user.dto";

/**
 * The signed-in user from the access token.
 * Defined behind `AuthGuard`; may be `undefined` behind `OptionalAuthGuard`.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserMetadata | undefined => {
    const request: RequestWithUser = context.switchToHttp().getRequest();
    return request.user;
  },
);
