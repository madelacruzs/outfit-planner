"use client";

import { Check, MapPin, RefreshCw, Shirt, UserRound } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CityPicker } from "@/components/city-picker";
import { usePhotoUrls } from "@/components/item-photo";
import { Notes, OutfitGrid } from "@/components/outfit";
import { Button, buttonVariants } from "@/components/ui/button";
import { Chips } from "@/components/ui/choice";
import { Card, EmptyState, ErrorMessage, Spinner } from "@/components/ui/layout";
import { WeatherSummary } from "@/components/weather";
import { CATEGORY_LABELS, OCCASION_LABELS } from "@/lib/catalog";
import {
  clearOutfit,
  getProfile,
  getRecentlyWorn,
  getTodayOutfit,
  listItems,
  saveOutfit,
  saveProfile,
} from "@/lib/data";
import { generateOutfits } from "@/lib/outfit-engine";
import { OCCASIONS, type DayWeather, type Item, type Occasion, type Place, type Profile, type SavedOutfit } from "@/lib/types";
import { capitalize, cn, formatDayLabel, toISODate } from "@/lib/utils";
import { getTodayWeather } from "@/lib/weather";

const OCCASION_KEY = "outfit-planner:occasion";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 20) return "Buenas tardes";
  return "Buenas noches";
}

export default function TodayPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [recentlyWorn, setRecentlyWorn] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState<SavedOutfit | null>(null);
  const [weather, setWeather] = useState<DayWeather | null>(null);
  const [loading, setLoading] = useState(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [occasion, setOccasion] = useState<Occasion>("casual");
  const [index, setIndex] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadWeather = useCallback(async (p: Profile | null) => {
    if (p?.latitude == null || p.longitude == null) return;
    try {
      setWeatherError(null);
      setWeather(await getTodayWeather(p.latitude, p.longitude));
    } catch (e) {
      setWeatherError(e instanceof Error ? e.message : "No se pudo obtener el clima.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = localStorage.getItem(OCCASION_KEY) as Occasion | null;
        const [p, list, worn, today] = await Promise.all([
          getProfile(),
          listItems(),
          getRecentlyWorn(),
          getTodayOutfit(),
        ]);
        if (cancelled) return;
        if (stored && OCCASIONS.includes(stored)) setOccasion(stored);
        setProfile(p);
        setItems(list);
        setRecentlyWorn(worn);
        setSaved(today);
        await loadWeather(p);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Algo salió mal.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadWeather]);

  // Today's choice doesn't count as "recently worn" while choosing.
  const wornBeforeToday = useMemo(() => {
    if (!saved) return recentlyWorn;
    const copy = { ...recentlyWorn };
    for (const id of saved.item_ids) if (copy[id] === 0) delete copy[id];
    return copy;
  }, [recentlyWorn, saved]);

  const result = useMemo(
    () => (weather ? generateOutfits({ items, weather, occasion, recentlyWorn: wornBeforeToday }) : null),
    [items, weather, occasion, wornBeforeToday],
  );

  const savedItems = useMemo(() => {
    if (!saved) return null;
    const byId = new Map(items.map((i) => [i.id, i]));
    const list = saved.item_ids.map((id) => byId.get(id)).filter((i): i is Item => Boolean(i));
    return list.length ? list : null;
  }, [saved, items]);

  const outfit = result?.outfits.length ? result.outfits[index % result.outfits.length] : null;
  const shownItems = savedItems ?? outfit?.items ?? [];
  const photoUrls = usePhotoUrls(shownItems);

  async function chooseCity(place: Place) {
    setPickerOpen(false);
    const changes = {
      city_name: place.name,
      country: place.country,
      latitude: place.latitude,
      longitude: place.longitude,
    };
    const next = { ...(profile ?? { id: "", display_name: null }), ...changes } as Profile;
    setProfile(next);
    setWeather(null);
    setIndex(0);
    try {
      await saveProfile(changes);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar la ciudad.");
    }
    await loadWeather(next);
  }

  function changeOccasion(value: Occasion) {
    setOccasion(value);
    setIndex(0);
    localStorage.setItem(OCCASION_KEY, value);
  }

  async function wearIt() {
    if (!outfit || !weather) return;
    setSaving(true);
    setError(null);
    try {
      const record = {
        worn_on: toISODate(new Date()),
        city_name: profile?.city_name ?? null,
        occasion,
        item_ids: outfit.items.map((i) => i.id),
        weather,
      };
      await saveOutfit(record);
      setSaved({ ...record, id: "local", user_id: "", created_at: new Date().toISOString() });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  }

  async function changeChoice() {
    if (!saved) return;
    setSaving(true);
    try {
      await clearOutfit(saved.worn_on);
      setSaved(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cambiar.");
    } finally {
      setSaving(false);
    }
  }

  const name = profile?.display_name?.split(" ")[0];
  const hasCity = profile?.latitude != null;

  return (
    <>
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-base text-muted">{capitalize(formatDayLabel(toISODate(new Date())))}</p>
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight">
            {greeting()}
            {name ? `, ${name}` : ""}
          </h1>
        </div>
        <Link href="/perfil" aria-label="Mi perfil" className={buttonVariants({ variant: "secondary", size: "icon" })}>
          <UserRound />
        </Link>
      </header>

      {loading ? (
        <Spinner />
      ) : !hasCity ? (
        <EmptyState
          icon={<MapPin />}
          title="¿Dónde estás hoy?"
          description="Elige tu ciudad para ver el clima y recibir un outfit a medida."
          action={<Button onClick={() => setPickerOpen(true)}>Elegir ciudad</Button>}
        />
      ) : (
        <div className="space-y-5">
          <Card>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="-ml-1 mb-4 inline-flex items-center gap-1.5 rounded-full px-1 text-base font-bold text-accent hover:underline"
            >
              <MapPin className="size-5" aria-hidden />
              {profile?.city_name}
              <span className="font-normal text-muted">· cambiar</span>
            </button>
            {weather ? (
              <WeatherSummary weather={weather} />
            ) : weatherError ? (
              <div className="space-y-3">
                <ErrorMessage>{weatherError}</ErrorMessage>
                <Button variant="secondary" onClick={() => loadWeather(profile)}>
                  Reintentar
                </Button>
              </div>
            ) : (
              <p className="text-muted">Consultando el clima…</p>
            )}
          </Card>

          {items.length === 0 ? (
            <EmptyState
              icon={<Shirt />}
              title="Tu armario está vacío"
              description="Añade algunas prendas y calzado para que podamos sugerirte outfits."
              action={
                <Link href="/armario/nueva" className={buttonVariants()}>
                  Añadir mi primera prenda
                </Link>
              }
            />
          ) : savedItems ? (
            <section aria-labelledby="today-title" className="space-y-4">
              <h2 id="today-title" className="flex items-center gap-2 font-display text-2xl font-semibold">
                <Check className="size-6 text-accent" aria-hidden />
                Tu outfit de hoy
              </h2>
              <OutfitGrid items={savedItems} photoUrls={photoUrls} />
              <Button variant="secondary" onClick={changeChoice} loading={saving}>
                Elegir otro
              </Button>
            </section>
          ) : weather && result ? (
            <section aria-labelledby="suggestion-title" className="space-y-4">
              <h2 id="suggestion-title" className="font-display text-2xl font-semibold">
                Te sugerimos
              </h2>
              <Chips
                ariaLabel="Ocasión"
                options={OCCASIONS.map((o) => ({ value: o, label: OCCASION_LABELS[o] }))}
                selected={[occasion]}
                onToggle={changeOccasion}
              />

              {outfit ? (
                <>
                  <OutfitGrid items={outfit.items} photoUrls={photoUrls} />
                  <Notes notes={[...result.notes, ...outfit.notes]} />
                  {result.missing.length > 0 ? <MissingHint missing={result.missing} /> : null}
                  <div className="space-y-3 pt-1">
                    <Button onClick={wearIt} loading={saving}>
                      <Check />
                      Me lo pongo
                    </Button>
                    {result.outfits.length > 1 ? (
                      <Button variant="secondary" onClick={() => setIndex((i) => i + 1)}>
                        <RefreshCw />
                        Otra opción
                        <span className="font-normal text-muted">
                          ({(index % result.outfits.length) + 1} de {result.outfits.length})
                        </span>
                      </Button>
                    ) : null}
                  </div>
                </>
              ) : (
                <>
                  <Notes notes={result.notes} />
                  <MissingHint missing={result.missing} blocking />
                </>
              )}
            </section>
          ) : null}

          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}

      <CityPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={chooseCity} />
    </>
  );
}

function MissingHint({ missing, blocking = false }: { missing: string[]; blocking?: boolean }) {
  const labels = [...new Set(missing)].map((m) => CATEGORY_LABELS[m as keyof typeof CATEGORY_LABELS].toLowerCase());
  return (
    <Card className={cn("space-y-3", blocking ? "border-accent/40 bg-accent-soft" : "bg-soft shadow-none")}>
      <p className="text-base">
        {blocking
          ? "Aún no tenemos suficiente ropa para armar un outfit con este clima. Añade: "
          : "Para mejores sugerencias, añade: "}
        <strong>{labels.join(", ")}</strong>.
      </p>
      <Link
        href="/armario/nueva"
        className={buttonVariants({ variant: blocking ? "primary" : "secondary", size: "md" })}
      >
        Añadir prenda
      </Link>
    </Card>
  );
}
