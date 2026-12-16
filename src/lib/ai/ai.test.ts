import { describe, expect, it } from "vitest";
import { allowRequest } from "./rate-limit";
import { parseItemSuggestion } from "./tagging";

describe("parseItemSuggestion", () => {
  it("keeps valid values and drops unknown ones", () => {
    expect(
      parseItemSuggestion({
        name: "  Chaqueta de mezclilla  ",
        category: "outerwear",
        color: "fucsia",
        warmth: 3.4,
        occasions: ["casual", "playa", "casual"],
        waterproof: true,
      }),
    ).toEqual({ name: "Chaqueta de mezclilla", category: "outerwear", warmth: 3, occasions: ["casual"], waterproof: true });
  });

  it("ignores waterproof for categories that cannot be waterproof", () => {
    expect(parseItemSuggestion({ category: "top", color: "blanco", waterproof: true })).toEqual({
      category: "top",
      color: "blanco",
    });
  });

  it("returns nothing when no garment was recognised", () => {
    expect(parseItemSuggestion({ category: null, color: "negro" })).toEqual({});
    expect(parseItemSuggestion("no es json")).toEqual({});
    expect(parseItemSuggestion({ category: "top", warmth: 9 })).toEqual({ category: "top" });
  });
});

describe("allowRequest", () => {
  it("blocks after the limit and frees up once the window passes", () => {
    const key = "test-user";
    expect(allowRequest(key, 2, 1000, 0)).toBe(true);
    expect(allowRequest(key, 2, 1000, 10)).toBe(true);
    expect(allowRequest(key, 2, 1000, 20)).toBe(false);
    expect(allowRequest(key, 2, 1000, 1001)).toBe(true);
  });
});
