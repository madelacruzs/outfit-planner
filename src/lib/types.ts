export const CATEGORIES = ["top", "bottom", "dress", "outerwear", "shoes", "accessory"] as const;
export type Category = (typeof CATEGORIES)[number];

export const OCCASIONS = ["casual", "work", "formal", "sport"] as const;
export type Occasion = (typeof OCCASIONS)[number];

/** 1 = muy ligera … 5 = muy abrigada */
export type Warmth = 1 | 2 | 3 | 4 | 5;

export interface Item {
  id: string;
  user_id: string;
  name: string;
  category: Category;
  color: string;
  warmth: Warmth;
  occasions: Occasion[];
  waterproof: boolean;
  photo_path: string | null;
  created_at: string;
}

export type NewItem = Omit<Item, "id" | "user_id" | "created_at">;

export interface Profile {
  id: string;
  display_name: string | null;
  city_name: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface Place {
  name: string;
  country: string | null;
  admin1?: string | null;
  latitude: number;
  longitude: number;
}

export interface DayWeather {
  date: string;
  tempMax: number;
  tempMin: number;
  feelsMax: number;
  feelsMin: number;
  precipitationProbability: number;
  precipitationSum: number;
  windMax: number;
  weatherCode: number;
  /** true when based on last year's data instead of a real forecast */
  estimated?: boolean;
}

export interface SavedOutfit {
  id: string;
  user_id: string;
  worn_on: string;
  city_name: string | null;
  occasion: Occasion;
  item_ids: string[];
  weather: DayWeather | null;
  created_at: string;
}

export interface TripDayPlan {
  date: string;
  weather: DayWeather;
  itemIds: string[];
  notes: string[];
}

export interface Trip {
  id: string;
  user_id: string;
  city_name: string;
  country: string | null;
  latitude: number;
  longitude: number;
  start_date: string;
  end_date: string;
  occasion: Occasion;
  plan: TripDayPlan[];
  created_at: string;
}
