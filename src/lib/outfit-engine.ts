import { getColor } from "./catalog";
import type { Category, DayWeather, Item, Occasion, TripDayPlan } from "./types";

export interface Conditions {
  /** Representative "feels like" temperature for the day in °C. */
  effectiveTemp: number;
  /** 1 (very light clothes) … 5 (very warm clothes) */
  targetWarmth: number;
  rainy: boolean;
  windy: boolean;
  bigSwing: boolean;
  needsOuterwear: boolean;
}

export interface Outfit {
  items: Item[];
  score: number;
  notes: string[];
}

export interface EngineInput {
  items: Item[];
  weather: DayWeather;
  occasion: Occasion;
  /** itemId -> days since last worn (0 = today) */
  recentlyWorn?: Record<string, number>;
  /** Maximum number of alternative outfits to return. */
  limit?: number;
}

export interface EngineResult {
  conditions: Conditions;
  outfits: Outfit[];
  /** Categories the user should add to get a complete outfit. */
  missing: Category[];
  notes: string[];
}

const CANDIDATES_PER_SLOT = 6;
const SLOT_ORDER: Category[] = ["outerwear", "dress", "top", "bottom", "shoes", "accessory"];

export function getConditions(weather: DayWeather): Conditions {
  const max = Number.isFinite(weather.feelsMax) ? weather.feelsMax : weather.tempMax;
  const min = Number.isFinite(weather.feelsMin) ? weather.feelsMin : weather.tempMin;
  // Weighted towards daytime, when the outfit is mostly worn.
  const effectiveTemp = max * 0.65 + min * 0.35;
  const targetWarmth = warmthForTemperature(effectiveTemp);
  const rainy = weather.precipitationProbability >= 50 || weather.precipitationSum >= 1;
  const windy = weather.windMax >= 35;
  const bigSwing = weather.tempMax - weather.tempMin >= 10;
  const needsOuterwear = targetWarmth >= 3 || rainy || (windy && targetWarmth >= 2);
  return { effectiveTemp, targetWarmth, rainy, windy, bigSwing, needsOuterwear };
}

export function warmthForTemperature(temp: number): number {
  if (temp >= 26) return 1;
  if (temp >= 20) return 2;
  if (temp >= 14) return 3;
  if (temp >= 7) return 4;
  return 5;
}

function matchesOccasion(item: Item, occasion: Occasion): boolean {
  return item.occasions.length === 0 || item.occasions.includes(occasion);
}

interface Scored {
  item: Item;
  penalty: number;
  offOccasion: boolean;
}

function piecePenalty(
  item: Item,
  target: number,
  occasion: Occasion,
  conditions: Conditions,
  recentlyWorn: Record<string, number>,
): Scored | null {
  const diff = Math.abs(item.warmth - target);
  if (diff >= 3) return null;
  let penalty = diff * 2;

  const offOccasion = !matchesOccasion(item, occasion);
  if (offOccasion) penalty += 4;

  if (conditions.rainy && item.waterproof && (item.category === "outerwear" || item.category === "shoes")) {
    penalty -= 2;
  }

  const daysAgo = recentlyWorn[item.id];
  if (daysAgo !== undefined && daysAgo >= 0 && daysAgo <= 2) penalty += 3 - daysAgo;

  return { item, penalty, offOccasion };
}

function bestCandidates(
  items: Item[],
  category: Category,
  target: number,
  occasion: Occasion,
  conditions: Conditions,
  recentlyWorn: Record<string, number>,
): Scored[] {
  return items
    .filter((i) => i.category === category)
    .map((i) => piecePenalty(i, target, occasion, conditions, recentlyWorn))
    .filter((s): s is Scored => s !== null)
    .sort((a, b) => a.penalty - b.penalty || a.item.id.localeCompare(b.item.id))
    .slice(0, CANDIDATES_PER_SLOT);
}

function pairKey(a: string, b: string) {
  return [a, b].sort().join("|");
}

const CLASHING_FAMILIES = new Set(
  [
    ["red", "pink"],
    ["red", "orange"],
    ["orange", "pink"],
    ["green", "red"],
    ["purple", "yellow"],
    ["orange", "purple"],
  ].map(([a, b]) => pairKey(a, b)),
);

/** Lower is better. Neutrals combine with everything. */
export function colorPenalty(colorIds: string[]): number {
  const colors = colorIds.map(getColor);
  const patterns = colors.filter((c) => c.family === "pattern").length;
  const families = [
    ...new Set(colors.filter((c) => !c.neutral && c.family !== "pattern").map((c) => c.family as string)),
  ];

  let penalty = 0;
  if (patterns > 1) penalty += 4;
  if (patterns >= 1 && families.length >= 1) penalty += 1.5 * families.length;

  if (families.length === 2) {
    penalty += CLASHING_FAMILIES.has(pairKey(families[0], families[1])) ? 3 : 1;
  } else if (families.length >= 3) {
    penalty += 4 + (families.length - 3) * 2;
  }
  return penalty;
}

function outfitKey(items: Item[]) {
  return items
    .map((i) => i.id)
    .sort()
    .join(",");
}

function sortForDisplay(items: Item[]): Item[] {
  return [...items].sort((a, b) => SLOT_ORDER.indexOf(a.category) - SLOT_ORDER.indexOf(b.category));
}

export function generateOutfits(input: EngineInput): EngineResult {
  const { items, weather, occasion, recentlyWorn = {}, limit = 12 } = input;
  const conditions = getConditions(weather);
  const { targetWarmth, needsOuterwear } = conditions;
  const baseTarget = needsOuterwear && targetWarmth >= 3 ? targetWarmth - 1 : targetWarmth;

  const pick = (category: Category, target: number) =>
    bestCandidates(items, category, target, occasion, conditions, recentlyWorn);

  const tops = pick("top", baseTarget);
  const bottoms = pick("bottom", baseTarget);
  const dresses = pick("dress", baseTarget);
  const outers = needsOuterwear ? pick("outerwear", Math.max(targetWarmth, 2)) : [];
  const shoes = pick("shoes", targetWarmth);
  const accessories = targetWarmth >= 4 ? pick("accessory", targetWarmth).filter((s) => s.item.warmth >= 3) : [];

  const bases: Scored[][] = [];
  for (const t of tops) for (const b of bottoms) bases.push([t, b]);
  for (const d of dresses) bases.push([d]);

  const notes = conditionNotes(conditions);
  const missing: Category[] = [];

  if (bases.length === 0) {
    const hasTop = items.some((i) => i.category === "top");
    const hasBottom = items.some((i) => i.category === "bottom");
    if (!hasTop) missing.push("top");
    if (!hasBottom) missing.push("bottom");
    if (hasTop && hasBottom) missing.push("top", "bottom");
    return { conditions, outfits: [], missing: [...new Set(missing)], notes };
  }
  if (shoes.length === 0) missing.push("shoes");
  if (needsOuterwear && outers.length === 0) missing.push("outerwear");

  const outerOptions: (Scored | null)[] = outers.length ? outers : [null];
  const shoeOptions: (Scored | null)[] = shoes.length ? shoes : [null];
  const accessory = accessories[0] ?? null;

  const all: { scored: Scored[]; score: number }[] = [];
  for (const base of bases) {
    for (const outer of outerOptions) {
      for (const shoe of shoeOptions) {
        const scored = [...base, outer, shoe, accessory].filter((s): s is Scored => s !== null);
        const piecesPenalty = scored.reduce((sum, s) => sum + s.penalty, 0);
        const colors = scored.filter((s) => s.item.category !== "accessory").map((s) => s.item.color);
        all.push({ scored, score: piecesPenalty + colorPenalty(colors) });
      }
    }
  }

  all.sort((a, b) => a.score - b.score || outfitKey(a.scored.map((s) => s.item)).localeCompare(outfitKey(b.scored.map((s) => s.item))));

  // Greedy diverse selection so "Otra opción" shows a genuinely different outfit.
  const selected: typeof all = [];
  const seen = new Set<string>();
  const remaining = [...all];
  while (selected.length < limit && remaining.length > 0) {
    let bestIndex = 0;
    let bestValue = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const ids = new Set(remaining[i].scored.map((s) => s.item.id));
      const overlap = selected.reduce(
        (max, s) => Math.max(max, s.scored.filter((x) => ids.has(x.item.id)).length),
        0,
      );
      const value = remaining[i].score + overlap * 1.2;
      if (value < bestValue) {
        bestValue = value;
        bestIndex = i;
      }
    }
    const [chosen] = remaining.splice(bestIndex, 1);
    const key = outfitKey(chosen.scored.map((s) => s.item));
    if (seen.has(key)) continue;
    seen.add(key);
    selected.push(chosen);
  }

  const outfits = selected.map(({ scored, score }) => {
    const outfitNotes: string[] = [];
    if (scored.some((s) => s.offOccasion)) {
      outfitNotes.push("Incluye alguna prenda que no marcaste para esta ocasión.");
    }
    if (conditions.rainy && !scored.some((s) => s.item.waterproof)) {
      outfitNotes.push("Ninguna prenda es impermeable: no olvides el paraguas.");
    }
    return { items: sortForDisplay(scored.map((s) => s.item)), score, notes: outfitNotes };
  });

  return { conditions, outfits, missing, notes };
}

export function conditionNotes(c: Conditions): string[] {
  const notes: string[] = [];
  if (c.rainy) notes.push("Es probable que llueva: lleva paraguas.");
  if (c.bigSwing) notes.push("Gran diferencia entre mañana y tarde: vístete por capas.");
  if (c.windy) notes.push("Habrá viento: mejor algo que lo corte.");
  if (c.targetWarmth === 1) notes.push("Hace calor: elige telas frescas y colores claros.");
  return notes;
}

export interface TripPlanResult {
  days: TripDayPlan[];
  missing: Category[];
}

/** Plans one outfit per day, nudging towards variety while allowing repeats. */
export function planTrip(items: Item[], days: DayWeather[], occasion: Occasion): TripPlanResult {
  const lastWornIndex = new Map<string, number>();
  const missing = new Set<Category>();
  const plan: TripDayPlan[] = days.map((weather, dayIndex) => {
    const recentlyWorn: Record<string, number> = {};
    for (const [id, idx] of lastWornIndex) recentlyWorn[id] = dayIndex - idx - 1;
    const result = generateOutfits({ items, weather, occasion, recentlyWorn, limit: 1 });
    result.missing.forEach((m) => missing.add(m));
    const outfit = result.outfits[0];
    outfit?.items.forEach((i) => lastWornIndex.set(i.id, dayIndex));
    return {
      date: weather.date,
      weather,
      itemIds: outfit?.items.map((i) => i.id) ?? [],
      notes: [...result.notes, ...(outfit?.notes ?? [])],
    };
  });
  return { days: plan, missing: [...missing] };
}

/** Unique items needed for the whole trip, in display order. */
export function packingList(plan: TripDayPlan[], items: Item[]): Item[] {
  const ids = new Set(plan.flatMap((d) => d.itemIds));
  return sortForDisplay(items.filter((i) => ids.has(i.id)));
}
