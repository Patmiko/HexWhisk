import { ForbiddenException } from "@nestjs/common";

import type { UserMetadata } from "../user/dto/user-metadata";
import { assertCanModify, isStaff } from "./permissions";

const user = (role: UserMetadata["role"], id = "user-id"): UserMetadata => ({
  id,
  email: `${id}@hexwhisk.app`,
  role,
});

describe("permissions", () => {
  it("treats admins and moderators as staff", () => {
    expect(isStaff(user("ADMIN"))).toBe(true);
    expect(isStaff(user("MODERATOR"))).toBe(true);
    expect(isStaff(user("USER"))).toBe(false);
  });

  it("lets the owner change their own content", () => {
    expect(() => assertCanModify(user("USER", "me"), "me", "recipes")).not.toThrow();
  });

  it("lets staff change anyone's content", () => {
    expect(() => assertCanModify(user("MODERATOR"), "someone-else", "comments")).not.toThrow();
    expect(() => assertCanModify(user("ADMIN"), "someone-else", "comments")).not.toThrow();
  });

  it("blocks other users with a clear message", () => {
    expect(() => assertCanModify(user("USER", "me"), "someone-else", "recipes")).toThrow(
      new ForbiddenException("You can only change your own recipes"),
    );
  });
});
