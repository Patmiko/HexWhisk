import type { TransformFnParams } from "class-transformer";

/**
 * Accepts a list sent as an array, a repeated form field, or one comma-separated string
 * ("quick,spicy"), which is how multipart forms and query strings usually carry it.
 */
export function toStringList({ value }: TransformFnParams): unknown {
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }
  return value;
}

export function trimString({ value }: TransformFnParams): unknown {
  return typeof value === "string" ? value.trim() : value;
}
