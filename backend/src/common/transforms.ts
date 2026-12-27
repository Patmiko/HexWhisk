import { plainToInstance } from "class-transformer";
import type { ClassConstructor, TransformFnParams } from "class-transformer";

/**
 * Accepts a list sent as an array, a JSON array string ('["quick","spicy"]'), a repeated form field,
 * or one comma-separated string ("quick,spicy"), which is how query strings usually carry it.
 */
export function toStringList({ value }: TransformFnParams): unknown {
  if (typeof value === "string") {
    if (value.trim().startsWith("[")) {
      return parseJson(value.trim());
    }
    return value
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }
  return value;
}

/** Emails are matched case-insensitively: always store and look them up trimmed and lowercase. */
export function normalizeEmail({ value }: TransformFnParams): unknown {
  return typeof value === "string" ? value.trim().toLowerCase() : value;
}

export function trimString({ value }: TransformFnParams): unknown {
  return typeof value === "string" ? value.trim() : value;
}

/** Trims text and turns an empty string into `null`. */
export function trimToNull({ value }: TransformFnParams): unknown {
  if (typeof value !== "string") {
    return value;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Multipart forms send booleans as text: "true" and "false" become booleans.
 * Anything else is passed through unchanged, so `@IsBoolean()` rejects it.
 */
export function toBoolean({ value }: TransformFnParams): unknown {
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  return value;
}

/**
 * Multipart forms can only carry text, so a list is sent there as a JSON string.
 * Returns the parsed value, or the original value when it is not valid JSON (validation then rejects it).
 */
export function parseJson(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

/** A list of strings sent as a JSON array (or a JSON string in multipart), each trimmed. */
export function toJsonStringList({ value }: TransformFnParams): unknown {
  const parsed = parseJson(value);
  return Array.isArray(parsed)
    ? parsed.map((item: unknown) => (typeof item === "string" ? item.trim() : item))
    : parsed;
}

/** A list of objects sent as a JSON array (or a JSON string in multipart), turned into `type` for validation. */
export function toJsonObjectList<T>(type: ClassConstructor<T>) {
  return ({ value }: TransformFnParams): unknown => {
    const parsed = parseJson(value);
    if (!Array.isArray(parsed)) {
      return parsed;
    }
    return parsed.map((item: unknown) =>
      item !== null && typeof item === "object" ? plainToInstance(type, item) : item,
    );
  };
}
