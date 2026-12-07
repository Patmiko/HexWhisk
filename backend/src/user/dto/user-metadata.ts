import type { Role, User } from "@prisma/client";

/** What the access token carries and what guards put on `request.user`. */
export interface UserMetadata {
  id: string;
  email: string;
  role: Role;
}

export function userToMetadata(user: User): UserMetadata {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}
