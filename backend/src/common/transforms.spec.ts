import type { TransformFnParams } from "class-transformer";

import { toStringList, trimString } from "./transforms";

const params = (value: unknown) => ({ value }) as TransformFnParams;

describe("transforms", () => {
  it("splits a comma-separated string into a clean list", () => {
    expect(toStringList(params("quick, spicy ,,dinner"))).toEqual(["quick", "spicy", "dinner"]);
  });

  it("turns an empty string into an empty list", () => {
    expect(toStringList(params(""))).toEqual([]);
  });

  it("leaves arrays and other values alone", () => {
    expect(toStringList(params(["quick", "spicy"]))).toEqual(["quick", "spicy"]);
    expect(toStringList(params(undefined))).toBeUndefined();
  });

  it("trims strings and leaves other values alone", () => {
    expect(trimString(params("  hello  "))).toBe("hello");
    expect(trimString(params(42))).toBe(42);
  });
});
