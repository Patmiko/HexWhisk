import type { User } from "@prisma/client";

/** Public author info, matching the Swift `Creator` model. Never includes the email. */
export interface CreatorResponse {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string | null;
}

export type CreatorSource = Pick<User, "id" | "name" | "handle" | "avatarUrl">;

/** Prisma `select` for the fields `toCreator` needs. */
export const creatorSelect = {
  id: true,
  name: true,
  handle: true,
  avatarUrl: true,
} as const;

export function displayName(user: CreatorSource): string {
  const name = user.name?.trim() ?? "";
  if (name.length > 0) {
    return name;
  }
  return user.handle ?? "HexWhisk cook";
}

export function toCreator(user: CreatorSource): CreatorResponse {
  return {
    id: user.id,
    name: displayName(user),
    handle: user.handle ?? "",
    avatarUrl: user.avatarUrl,
  };
}
