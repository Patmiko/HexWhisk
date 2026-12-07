import { ValidateIf } from "class-validator";

/**
 * Like `@IsOptional()`, but only for a missing field: an explicit `null` is still validated,
 * so it is rejected by the field's other rules instead of reaching the database.
 */
export function IsOptionalNonNull(): PropertyDecorator {
  return ValidateIf((_object: unknown, value: unknown) => value !== undefined);
}
