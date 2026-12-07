import { ForbiddenException } from "@nestjs/common";

import type { UserMetadata } from "../user/dto/user-metadata";

/** Admins and moderators can edit or remove any user's content. */
export function isStaff(user: UserMetadata): boolean {
  return user.role === "ADMIN" || user.role === "MODERATOR";
}

/** Throws unless `user` owns the content or is staff. */
export function assertCanModify(
  user: UserMetadata,
  ownerId: string,
  what: string,
): void {
  if (user.id !== ownerId && !isStaff(user)) {
    throw new ForbiddenException(`You can only change your own ${what}`);
  }
}
