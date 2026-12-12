import { describe, expect, it } from "vitest";
import { colorPenalty, generateOutfits, getConditions, planTrip, warmthForTemperature } from "./outfit-engine";
import type { Category, DayWeather, Item, Occasion, Warmth } from "./types";

let seq = 0;
function item(category: Category, warmth: Warmth, extra: Partial<Item> = {}): Item {
  seq += 1;
  return {
    id: `${category}-${seq}`,
    user_id: "u1",
    name: `${category} ${seq}`,
    category,
    color: "negro",
    warmth,
    occasions: ["casual"] as Occasion[],
    waterproof: false,
    photo_path: null,
    created_at: "2026-01-01",
    ...extra,
  };
}

function weather(max: number, min: number, extra: Partial<DayWeather> = {}): DayWeather {
  return {
    date: "2026-12-12",
    tempMax: max,
    tempMin: min,
    feelsMax: max,
    feelsMin: min,
    precipitationProbability: 0,
    precipitationSum: 0,
    windMax: 10,
    weatherCode: 0,
    ...extra,
  };
}

describe("conditions", () => {
  it("maps temperature to warmth levels", () => {
    expect(warmthForTemperature(30)).toBe(1);
    expect(warmthForTemperature(22)).toBe(2);
    expect(warmthForTemperature(16)).toBe(3);
    expect(warmthForTemperature(9)).toBe(4);
    expect(warmthForTemperature(-2)).toBe(5);
  });

  it("requires outerwear when cold or rainy", () => {
    expect(getConditions(weather(30, 22)).needsOuterwear).toBe(false);
    expect(getConditions(weather(12, 4)).needsOuterwear).toBe(true);
    expect(getConditions(weather(28, 22, { precipitationProbability: 80 })).needsOuterwear).toBe(true);
  });
});

describe("colorPenalty", () => {
  it("lets neutrals combine with anything", () => {
    expect(colorPenalty(["negro", "blanco", "rojo"])).toBe(0);
  });

  it("penalizes clashing colors more than harmonious ones", () => {
    expect(colorPenalty(["rojo", "rosa"])).toBeGreaterThan(colorPenalty(["azul", "rosa"]));
  });

  it("penalizes mixing two patterns", () => {
    expect(colorPenalty(["estampado", "estampado"])).toBeGreaterThanOrEqual(4);
  });
});

describe("generateOutfits", () => {
  it("builds a warm outfit with outerwear for cold days", () => {
    const items = [
      item("top", 1),
      item("top", 4),
      item("bottom", 1),
      item("bottom", 4),
      item("outerwear", 5),
      item("shoes", 1),
      item("shoes", 5),
    ];
    const { outfits, missing } = generateOutfits({ items, weather: weather(5, -2), occasion: "casual" });
    expect(missing).toEqual([]);
    const best = outfits[0].items;
    expect(best.map((i) => i.category)).toEqual(["outerwear", "top", "bottom", "shoes"]);
    expect(best.every((i) => i.warmth >= 4)).toBe(true);
  });

  it("skips outerwear and picks light pieces on hot days", () => {
    const items = [item("top", 1), item("top", 4), item("bottom", 1), item("outerwear", 4), item("shoes", 1)];
    const best = generateOutfits({ items, weather: weather(33, 24), occasion: "casual" }).outfits[0].items;
    expect(best.some((i) => i.category === "outerwear")).toBe(false);
    expect(best.every((i) => i.warmth === 1)).toBe(true);
  });

  it("prefers waterproof outerwear and shoes when it rains", () => {
    const items = [
      item("top", 3),
      item("bottom", 3),
      item("outerwear", 3),
      item("outerwear", 3, { waterproof: true, id: "rain-coat" }),
      item("shoes", 3),
      item("shoes", 3, { waterproof: true, id: "rain-boots" }),
    ];
    const best = generateOutfits({
      items,
      weather: weather(17, 12, { precipitationProbability: 90 }),
      occasion: "casual",
    }).outfits[0].items;
    expect(best.map((i) => i.id)).toEqual(expect.arrayContaining(["rain-coat", "rain-boots"]));
  });

  it("prefers items tagged for the chosen occasion", () => {
    const items = [
      item("top", 2, { id: "casual-top" }),
      item("top", 2, { id: "work-top", occasions: ["work"] }),
      item("bottom", 2, { occasions: ["work", "casual"] }),
      item("shoes", 2, { occasions: ["work", "casual"] }),
    ];
    const best = generateOutfits({ items, weather: weather(24, 18), occasion: "work" }).outfits[0].items;
    expect(best.map((i) => i.id)).toContain("work-top");
  });

  it("avoids repeating recently worn items", () => {
    const items = [item("top", 2, { id: "worn" }), item("top", 2, { id: "fresh" }), item("bottom", 2), item("shoes", 2)];
    const best = generateOutfits({
      items,
      weather: weather(24, 18),
      occasion: "casual",
      recentlyWorn: { worn: 0 },
    }).outfits[0].items;
    expect(best.map((i) => i.id)).toContain("fresh");
  });

  it("supports dresses as a complete base", () => {
    const items = [item("dress", 2), item("shoes", 2)];
    const { outfits } = generateOutfits({ items, weather: weather(24, 18), occasion: "casual" });
    expect(outfits[0].items.map((i) => i.category)).toEqual(["dress", "shoes"]);
  });

  it("reports missing categories when no outfit can be built", () => {
    const { outfits, missing } = generateOutfits({ items: [item("top", 2)], weather: weather(24, 18), occasion: "casual" });
    expect(outfits).toEqual([]);
    expect(missing).toContain("bottom");
  });

  it("returns distinct alternatives", () => {
    const items = [item("top", 2), item("top", 2), item("bottom", 2), item("bottom", 2), item("shoes", 2)];
    const { outfits } = generateOutfits({ items, weather: weather(24, 18), occasion: "casual" });
    const keys = outfits.map((o) => o.items.map((i) => i.id).sort().join());
    expect(new Set(keys).size).toBe(keys.length);
    expect(outfits.length).toBeGreaterThan(1);
  });
});

describe("planTrip", () => {
  it("varies tops across days when possible", () => {
    const items = [item("top", 2), item("top", 2), item("bottom", 2), item("shoes", 2)];
    const days = [weather(24, 18, { date: "2026-12-12" }), weather(24, 18, { date: "2026-12-13" })];
    const { days: plan } = planTrip(items, days, "casual");
    const topOf = (ids: string[]) => ids.find((id) => id.startsWith("top"));
    expect(topOf(plan[0].itemIds)).not.toBe(topOf(plan[1].itemIds));
  });
});
