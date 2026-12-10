import type { TransformFnParams } from "class-transformer";

import { IsString } from "class-validator";

import {
  parseJson,
  toBoolean,
  toJsonObjectList,
  toJsonStringList,
  toStringList,
  trimString,
  trimToNull,
} from "./transforms";

class Item {
  @IsString()
  name: string;
}

const params = (value: unknown) => ({ value }) as TransformFnParams;

describe("transforms", () => {
  it("reads multipart booleans and leaves other values for validation", () => {
    expect(toBoolean(params("true"))).toBe(true);
    expect(toBoolean(params("false"))).toBe(false);
    expect(toBoolean(params(true))).toBe(true);
    expect(toBoolean(params("yes"))).toBe("yes");
    expect(toBoolean(params(null))).toBeNull();
  });

  it("splits a comma-separated string into a clean list", () => {
    expect(toStringList(params("quick, spicy ,,dinner"))).toEqual(["quick", "spicy", "dinner"]);
  });

  it("turns an empty string into an empty list", () => {
    expect(toStringList(params(""))).toEqual([]);
  });

  it("parses a JSON array string", () => {
    expect(toStringList(params('["quick","spicy"]'))).toEqual(["quick", "spicy"]);
  });

  it("leaves arrays and other values alone", () => {
    expect(toStringList(params(["quick", "spicy"]))).toEqual(["quick", "spicy"]);
    expect(toStringList(params(undefined))).toBeUndefined();
  });

  it("trims strings and leaves other values alone", () => {
    expect(trimString(params("  hello  "))).toBe("hello");
    expect(trimString(params(42))).toBe(42);
  });

  it("trims to null", () => {
    expect(trimToNull(params("  tbsp "))).toBe("tbsp");
    expect(trimToNull(params("   "))).toBeNull();
    expect(trimToNull(params(null))).toBeNull();
    expect(trimToNull(params(undefined))).toBeUndefined();
  });

  it("parses JSON and keeps invalid JSON as it was", () => {
    expect(parseJson('[1,"a",null]')).toEqual([1, "a", null]);
    expect(parseJson("not json")).toBe("not json");
    expect(parseJson([1])).toEqual([1]);
  });

  it("reads a list of strings from JSON and trims each", () => {
    expect(toJsonStringList(params('[" Whisk. ","Fry."]'))).toEqual(["Whisk.", "Fry."]);
    expect(toJsonStringList(params(["a ", 3]))).toEqual(["a", 3]);
    expect(toJsonStringList(params("plain text"))).toBe("plain text");
  });

  it("reads a list of objects from JSON as class instances", () => {
    const result = toJsonObjectList(Item)(params('[{"name":"eggs"},"oops"]')) as unknown[];
    expect(result[0]).toBeInstanceOf(Item);
    expect(result[0]).toEqual({ name: "eggs" });
    expect(result[1]).toBe("oops");
    expect(toJsonObjectList(Item)(params('{"name":"eggs"}'))).toEqual({ name: "eggs" });
  });
});
