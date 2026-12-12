"use client";

import { createClient } from "./supabase/client";
import { PHOTO_BUCKET } from "./supabase/config";
import type { Item, NewItem, Occasion, Profile, SavedOutfit, Trip, TripDayPlan } from "./types";
import { addDays, toISODate } from "./utils";

function db() {
  return createClient();
}

function fail(error: { message: string } | null, fallback: string): never {
  console.error(error);
  throw new Error(fallback);
}

export async function getUserId(): Promise<string> {
  // RLS enforces ownership server-side, so the locally stored session is enough here.
  const { data, error } = await db().auth.getSession();
  if (error || !data.session) fail(error, "Tu sesión ha caducado. Vuelve a entrar.");
  return data.session.user.id;
}

// ── Perfil ────────────────────────────────────────────────────

export async function getProfile(): Promise<Profile | null> {
  const id = await getUserId();
  const { data, error } = await db().from("profiles").select("*").eq("id", id).maybeSingle();
  if (error) fail(error, "No se pudo cargar tu perfil.");
  return data as Profile | null;
}

export async function saveProfile(changes: Partial<Omit<Profile, "id">>): Promise<void> {
  const id = await getUserId();
  const { error } = await db()
    .from("profiles")
    .upsert({ id, ...changes, updated_at: new Date().toISOString() });
  if (error) fail(error, "No se pudo guardar tu perfil.");
}

// ── Prendas ───────────────────────────────────────────────────

export async function listItems(): Promise<Item[]> {
  const { data, error } = await db().from("items").select("*").order("created_at", { ascending: false });
  if (error) fail(error, "No se pudo cargar tu armario.");
  return data as Item[];
}

export async function getItem(id: string): Promise<Item | null> {
  const { data, error } = await db().from("items").select("*").eq("id", id).maybeSingle();
  if (error) fail(error, "No se pudo cargar la prenda.");
  return data as Item | null;
}

export async function createItem(item: NewItem): Promise<Item> {
  const { data, error } = await db().from("items").insert(item).select().single();
  if (error) fail(error, "No se pudo guardar la prenda.");
  return data as Item;
}

export async function updateItem(id: string, changes: Partial<NewItem>): Promise<void> {
  const { error } = await db().from("items").update(changes).eq("id", id);
  if (error) fail(error, "No se pudieron guardar los cambios.");
}

export async function deleteItem(item: Item): Promise<void> {
  const { error } = await db().from("items").delete().eq("id", item.id);
  if (error) fail(error, "No se pudo borrar la prenda.");
  if (item.photo_path) await deletePhoto(item.photo_path);
}

// ── Fotos ─────────────────────────────────────────────────────

export async function uploadPhoto(blob: Blob): Promise<string> {
  const userId = await getUserId();
  const path = `${userId}/${crypto.randomUUID()}.webp`;
  const { error } = await db()
    .storage.from(PHOTO_BUCKET)
    .upload(path, blob, { contentType: blob.type || "image/webp", cacheControl: "31536000" });
  if (error) fail(error, "No se pudo subir la foto.");
  photoUrlCache.delete(path);
  return path;
}

export async function deletePhoto(path: string): Promise<void> {
  await db().storage.from(PHOTO_BUCKET).remove([path]);
  photoUrlCache.delete(path);
}

const SIGNED_URL_TTL_SECONDS = 60 * 60;
const photoUrlCache = new Map<string, { url: string; expiresAt: number }>();

/** Returns signed URLs for private photos, cached in memory until shortly before they expire. */
export async function getPhotoUrls(paths: string[]): Promise<Record<string, string>> {
  const now = Date.now();
  const result: Record<string, string> = {};
  const missing: string[] = [];
  for (const path of new Set(paths)) {
    const cached = photoUrlCache.get(path);
    if (cached && cached.expiresAt > now) result[path] = cached.url;
    else missing.push(path);
  }
  if (missing.length) {
    const { data, error } = await db().storage.from(PHOTO_BUCKET).createSignedUrls(missing, SIGNED_URL_TTL_SECONDS);
    if (error) console.error(error);
    for (const entry of data ?? []) {
      if (!entry.signedUrl || !entry.path) continue;
      result[entry.path] = entry.signedUrl;
      photoUrlCache.set(entry.path, { url: entry.signedUrl, expiresAt: now + (SIGNED_URL_TTL_SECONDS - 120) * 1000 });
    }
  }
  return result;
}

// ── Outfits ───────────────────────────────────────────────────

/** itemId -> days since it was last worn, for the last few days. */
export async function getRecentlyWorn(days = 3): Promise<Record<string, number>> {
  const today = toISODate(new Date());
  const { data, error } = await db()
    .from("outfits")
    .select("worn_on,item_ids")
    .gte("worn_on", addDays(today, -days))
    .order("worn_on", { ascending: false });
  if (error) fail(error, "No se pudo cargar tu historial.");
  const result: Record<string, number> = {};
  const todayMs = Date.parse(today);
  for (const row of data as Pick<SavedOutfit, "worn_on" | "item_ids">[]) {
    const ago = Math.round((todayMs - Date.parse(row.worn_on)) / 86_400_000);
    for (const id of row.item_ids) result[id] = Math.min(result[id] ?? Infinity, ago);
  }
  return result;
}

export async function getTodayOutfit(): Promise<SavedOutfit | null> {
  const { data, error } = await db()
    .from("outfits")
    .select("*")
    .eq("worn_on", toISODate(new Date()))
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) fail(error, "No se pudo cargar tu outfit de hoy.");
  return data as SavedOutfit | null;
}

export async function saveOutfit(outfit: Omit<SavedOutfit, "id" | "user_id" | "created_at">): Promise<void> {
  const client = db();
  // Only one outfit per day: replace any previous choice for the same date.
  await client.from("outfits").delete().eq("worn_on", outfit.worn_on);
  const { error } = await client.from("outfits").insert(outfit);
  if (error) fail(error, "No se pudo guardar el outfit.");
}

export async function clearOutfit(date: string): Promise<void> {
  const { error } = await db().from("outfits").delete().eq("worn_on", date);
  if (error) fail(error, "No se pudo cambiar el outfit.");
}

// ── Viajes ────────────────────────────────────────────────────

export async function listTrips(): Promise<Trip[]> {
  const { data, error } = await db().from("trips").select("*").order("start_date", { ascending: true });
  if (error) fail(error, "No se pudieron cargar tus viajes.");
  return data as Trip[];
}

export async function getTrip(id: string): Promise<Trip | null> {
  const { data, error } = await db().from("trips").select("*").eq("id", id).maybeSingle();
  if (error) fail(error, "No se pudo cargar el viaje.");
  return data as Trip | null;
}

export async function createTrip(trip: {
  city_name: string;
  country: string | null;
  latitude: number;
  longitude: number;
  start_date: string;
  end_date: string;
  occasion: Occasion;
  plan: TripDayPlan[];
}): Promise<Trip> {
  const { data, error } = await db().from("trips").insert(trip).select().single();
  if (error) fail(error, "No se pudo guardar el viaje.");
  return data as Trip;
}

export async function updateTripPlan(id: string, plan: TripDayPlan[]): Promise<void> {
  const { error } = await db().from("trips").update({ plan }).eq("id", id);
  if (error) fail(error, "No se pudo actualizar el viaje.");
}

export async function deleteTrip(id: string): Promise<void> {
  const { error } = await db().from("trips").delete().eq("id", id);
  if (error) fail(error, "No se pudo borrar el viaje.");
}
