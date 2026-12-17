import { CATEGORY_HINTS, COLORS, WARMTH_HINTS } from "../catalog";
import { CATEGORIES, OCCASIONS, type Category, type Occasion, type Warmth } from "../types";

export interface ItemSuggestion {
  name?: string;
  category?: Category;
  color?: string;
  warmth?: Warmth;
  occasions?: Occasion[];
  waterproof?: boolean;
}

export const TAGGING_PROMPT = `Eres un asistente de moda que cataloga prendas a partir de una foto.
Describe SOLO la prenda principal de la foto. Responde únicamente con un objeto JSON:
{
  "name": <nombre corto en español, máx. 40 caracteres, p. ej. "Blusa blanca de lino">,
  "category": <uno de: ${CATEGORIES.map((c) => `"${c}" (${CATEGORY_HINTS[c]})`).join(", ")}>,
  "color": <uno de: ${COLORS.map((c) => `"${c.id}"`).join(", ")}; usa "estampado" si tiene un estampado visible>,
  "warmth": <1-5: ${Object.entries(WARMTH_HINTS)
    .map(([k, v]) => `${k} = ${v}`)
    .join("; ")}>,
  "occasions": <lista con uno o más de: ${OCCASIONS.map((o) => `"${o}"`).join(", ")}>,
  "waterproof": <true solo si es abrigo o calzado claramente impermeable>
}
Si la foto no muestra una prenda, responde {"category": null}.`;

const COLOR_IDS = new Set(COLORS.map((c) => c.id));

/** Keeps only valid values from the AI reply so it can never break the form. */
export function parseItemSuggestion(raw: unknown): ItemSuggestion {
  if (!raw || typeof raw !== "object") return {};
  const r = raw as Record<string, unknown>;
  if (typeof r.category !== "string" || !(CATEGORIES as readonly string[]).includes(r.category)) return {};

  const out: ItemSuggestion = { category: r.category as Category };
  if (typeof r.name === "string" && r.name.trim()) out.name = r.name.trim().slice(0, 80);
  if (typeof r.color === "string" && COLOR_IDS.has(r.color)) out.color = r.color;

  const warmth = Math.round(Number(r.warmth));
  if (warmth >= 1 && warmth <= 5) out.warmth = warmth as Warmth;

  if (Array.isArray(r.occasions)) {
    const occasions = [...new Set(r.occasions)].filter((o): o is Occasion =>
      (OCCASIONS as readonly unknown[]).includes(o),
    );
    if (occasions.length) out.occasions = occasions;
  }

  if (out.category === "outerwear" || out.category === "shoes") out.waterproof = r.waterproof === true;
  return out;
}
