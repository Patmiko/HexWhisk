/** Handles nobody can take, because they clash with routes like /profiles/me. */
export const RESERVED_HANDLES = new Set(["me", "admin", "hexwhisk"]);
