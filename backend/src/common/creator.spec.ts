import { displayName, toCreator } from "./creator";

const base = { id: "id-1", avatarUrl: null };

describe("creator helpers", () => {
  describe("displayName", () => {
    it("uses the trimmed name when there is one", () => {
      expect(displayName({ ...base, name: "  Mika Moon ", handle: "mikamoon" })).toBe("Mika Moon");
    });

    it("falls back to the handle when the name is empty or blank", () => {
      expect(displayName({ ...base, name: "", handle: "mikamoon" })).toBe("mikamoon");
      expect(displayName({ ...base, name: "   ", handle: "mikamoon" })).toBe("mikamoon");
      expect(displayName({ ...base, name: null, handle: "mikamoon" })).toBe("mikamoon");
    });

    it("falls back to a generic name when there is neither", () => {
      expect(displayName({ ...base, name: null, handle: null })).toBe("HexWhisk cook");
    });
  });

  describe("toCreator", () => {
    it("returns only the public fields", () => {
      const creator = toCreator({
        ...base,
        name: "Mika Moon",
        handle: "mikamoon",
        // Extra private fields must never leak into the response.
        ...({ email: "mika@hexwhisk.app", password: "hash" } as object),
      });
      expect(creator).toEqual({
        id: "id-1",
        name: "Mika Moon",
        handle: "mikamoon",
        avatarUrl: null,
      });
    });

    it("uses an empty handle when none is set", () => {
      expect(toCreator({ ...base, name: "Mika", handle: null }).handle).toBe("");
    });
  });
});
