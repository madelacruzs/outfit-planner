import { addDays, daysBetween, toISODate } from "./utils";
import type { DayWeather, Place } from "./types";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive";
/** Open-Meteo provides up to 16 forecast days (today included). */
export const FORECAST_DAYS = 16;

interface GeocodingResponse {
  results?: { name: string; country?: string; admin1?: string; latitude: number; longitude: number }[];
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(q)}&count=6&language=es&format=json`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("No se pudo buscar la ciudad.");
  const data = (await res.json()) as GeocodingResponse;
  return (data.results ?? []).map((r) => ({
    name: r.name,
    country: r.country ?? null,
    admin1: r.admin1 ?? null,
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

interface DailyResponse {
  daily?: {
    time: string[];
    temperature_2m_max: (number | null)[];
    temperature_2m_min: (number | null)[];
    apparent_temperature_max: (number | null)[];
    apparent_temperature_min: (number | null)[];
    precipitation_probability_max?: (number | null)[];
    precipitation_sum: (number | null)[];
    wind_speed_10m_max: (number | null)[];
    weather_code: (number | null)[];
  };
}

const DAILY_FIELDS = [
  "temperature_2m_max",
  "temperature_2m_min",
  "apparent_temperature_max",
  "apparent_temperature_min",
  "precipitation_sum",
  "wind_speed_10m_max",
  "weather_code",
];

function parseDaily(data: DailyResponse, estimated: boolean, dateShiftYears = 0): DayWeather[] {
  const d = data.daily;
  if (!d) return [];
  return d.time.map((date, i) => {
    const tempMax = d.temperature_2m_max[i] ?? NaN;
    const tempMin = d.temperature_2m_min[i] ?? NaN;
    const precipitationSum = d.precipitation_sum[i] ?? 0;
    const probability = d.precipitation_probability_max?.[i];
    return {
      date: dateShiftYears ? shiftYear(date, dateShiftYears) : date,
      tempMax,
      tempMin,
      feelsMax: d.apparent_temperature_max[i] ?? tempMax,
      feelsMin: d.apparent_temperature_min[i] ?? tempMin,
      precipitationProbability: probability ?? (precipitationSum >= 1 ? 70 : precipitationSum > 0 ? 30 : 5),
      precipitationSum,
      windMax: d.wind_speed_10m_max[i] ?? 0,
      weatherCode: d.weather_code[i] ?? 0,
      ...(estimated ? { estimated: true } : {}),
    };
  });
}

function shiftYear(isoDate: string, years: number): string {
  const [y, m, d] = isoDate.split("-");
  const day = m === "02" && d === "29" ? "28" : d;
  return `${Number(y) + years}-${m}-${day}`;
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("No se pudo obtener el clima. Inténtalo de nuevo.");
  return (await res.json()) as T;
}

/**
 * Daily weather for an inclusive date range. Days inside the forecast window use the
 * real forecast; later days are estimated from the same dates of the previous year.
 */
export async function getDailyWeather(
  latitude: number,
  longitude: number,
  startDate: string,
  endDate: string,
  signal?: AbortSignal,
): Promise<DayWeather[]> {
  const today = toISODate(new Date());
  const lastForecastDay = addDays(today, FORECAST_DAYS - 1);
  const coords = `latitude=${latitude}&longitude=${longitude}&timezone=auto`;
  const results: DayWeather[] = [];

  const forecastStart = startDate < today ? today : startDate;
  const forecastEnd = endDate > lastForecastDay ? lastForecastDay : endDate;
  if (forecastStart <= forecastEnd) {
    const url =
      `${FORECAST_URL}?${coords}&daily=${[...DAILY_FIELDS, "precipitation_probability_max"].join(",")}` +
      `&start_date=${forecastStart}&end_date=${forecastEnd}`;
    results.push(...parseDaily(await getJson<DailyResponse>(url, signal), false));
  }

  if (endDate > lastForecastDay) {
    const estStart = startDate > lastForecastDay ? startDate : addDays(lastForecastDay, 1);
    const url =
      `${ARCHIVE_URL}?${coords}&daily=${DAILY_FIELDS.join(",")}` +
      `&start_date=${shiftYear(estStart, -1)}&end_date=${shiftYear(endDate, -1)}`;
    results.push(...parseDaily(await getJson<DailyResponse>(url, signal), true, 1));
  }

  return results.filter((d) => Number.isFinite(d.tempMax) && Number.isFinite(d.tempMin));
}

export async function getTodayWeather(latitude: number, longitude: number, signal?: AbortSignal) {
  const today = toISODate(new Date());
  const [day] = await getDailyWeather(latitude, longitude, today, today, signal);
  if (!day) throw new Error("No hay datos de clima para hoy.");
  return day;
}

export function tripLengthDays(startDate: string, endDate: string) {
  return daysBetween(startDate, endDate) + 1;
}

export type WeatherKind = "clear" | "partly" | "cloudy" | "fog" | "drizzle" | "rain" | "snow" | "storm";

/** WMO weather interpretation codes → simple kind + Spanish label. */
export function describeWeather(code: number): { kind: WeatherKind; label: string } {
  if (code === 0) return { kind: "clear", label: "Despejado" };
  if (code <= 2) return { kind: "partly", label: "Parcialmente nublado" };
  if (code === 3) return { kind: "cloudy", label: "Nublado" };
  if (code === 45 || code === 48) return { kind: "fog", label: "Niebla" };
  if (code >= 51 && code <= 57) return { kind: "drizzle", label: "Llovizna" };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { kind: "rain", label: "Lluvia" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { kind: "snow", label: "Nieve" };
  if (code >= 95) return { kind: "storm", label: "Tormenta" };
  return { kind: "cloudy", label: "Nublado" };
}

export function formatPlace(place: { name: string; admin1?: string | null; country?: string | null }) {
  return [place.name, place.admin1 && place.admin1 !== place.name ? place.admin1 : null, place.country]
    .filter(Boolean)
    .join(", ");
}
