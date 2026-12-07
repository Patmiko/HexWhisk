/** bcrypt only uses the first 72 bytes of a password, so longer ones are refused instead of silently cut. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;
