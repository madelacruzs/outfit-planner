import type { Category, Occasion, Warmth } from "./types";

export const CATEGORY_LABELS: Record<Category, string> = {
  top: "Parte de arriba",
  bottom: "Parte de abajo",
  dress: "Vestido / mono",
  outerwear: "Abrigo / chaqueta",
  shoes: "Calzado",
  accessory: "Accesorio",
};

export const CATEGORY_HINTS: Record<Category, string> = {
  top: "Blusas, camisas, camisetas, suéteres",
  bottom: "Pantalones, faldas, shorts",
  dress: "Vestidos, monos, enterizos",
  outerwear: "Chaquetas, abrigos, gabardinas",
  shoes: "Zapatos, botas, tenis, sandalias",
  accessory: "Bufandas, gorros, bolsos",
};

export const OCCASION_LABELS: Record<Occasion, string> = {
  casual: "Casual",
  work: "Trabajo",
  formal: "Formal / Evento",
  sport: "Deporte",
};

export const WARMTH_LABELS: Record<Warmth, string> = {
  1: "Muy ligera",
  2: "Ligera",
  3: "Media",
  4: "Abrigada",
  5: "Muy abrigada",
};

export const WARMTH_HINTS: Record<Warmth, string> = {
  1: "Tirantes, lino, shorts, sandalias",
  2: "Manga corta, algodón, tenis ligeros",
  3: "Manga larga, punto fino, chaqueta ligera",
  4: "Suéter grueso, chaqueta acolchada, botines",
  5: "Abrigo de invierno, lana gruesa, botas forradas",
};

export interface ColorOption {
  id: string;
  label: string;
  /** CSS background value */
  hex: string;
  neutral: boolean;
  /** Hue family used for harmony rules; neutrals have none. */
  family?: "red" | "pink" | "orange" | "yellow" | "green" | "blue" | "purple" | "pattern";
}

export const COLORS: ColorOption[] = [
  { id: "negro", label: "Negro", hex: "#1c1917", neutral: true },
  { id: "blanco", label: "Blanco", hex: "#fafaf9", neutral: true },
  { id: "gris", label: "Gris", hex: "#9ca3af", neutral: true },
  { id: "beige", label: "Beige", hex: "#e7d8c0", neutral: true },
  { id: "camel", label: "Camel", hex: "#c19a6b", neutral: true },
  { id: "marron", label: "Marrón", hex: "#6b4423", neutral: true },
  { id: "azul-marino", label: "Azul marino", hex: "#1e2a4a", neutral: true },
  { id: "denim", label: "Mezclilla", hex: "#4a6a8a", neutral: true },
  { id: "rojo", label: "Rojo", hex: "#c0392b", neutral: false, family: "red" },
  { id: "vino", label: "Vino", hex: "#722f37", neutral: false, family: "red" },
  { id: "rosa", label: "Rosa", hex: "#f4a6b8", neutral: false, family: "pink" },
  { id: "naranja", label: "Naranja", hex: "#e67e22", neutral: false, family: "orange" },
  { id: "amarillo", label: "Amarillo", hex: "#f1c40f", neutral: false, family: "yellow" },
  { id: "verde", label: "Verde", hex: "#2e8b57", neutral: false, family: "green" },
  { id: "verde-oliva", label: "Verde oliva", hex: "#708238", neutral: false, family: "green" },
  { id: "azul", label: "Azul", hex: "#3b82f6", neutral: false, family: "blue" },
  { id: "celeste", label: "Celeste", hex: "#a5d8f3", neutral: false, family: "blue" },
  { id: "morado", label: "Morado", hex: "#7e57c2", neutral: false, family: "purple" },
  {
    id: "estampado",
    label: "Estampado",
    hex: "conic-gradient(#f4a6b8, #f1c40f, #3b82f6, #2e8b57, #f4a6b8)",
    neutral: false,
    family: "pattern",
  },
];

const COLOR_MAP = new Map(COLORS.map((c) => [c.id, c]));

export function getColor(id: string): ColorOption {
  return COLOR_MAP.get(id) ?? { id, label: id, hex: "#d6d3d1", neutral: true };
}
