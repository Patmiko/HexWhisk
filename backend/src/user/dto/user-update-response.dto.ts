import type { User } from "@prisma/client";

export interface UserUpdateResponseDto {
  email?: string;
  bio: string | null;
  name: string | null;
}

export function userToUserUpdateDto(user: User): UserUpdateResponseDto {
  return {
    email: user.email,
    bio: user.bio,
    name: user.name,
  };
}
