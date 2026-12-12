"use client";

import { Luggage, RefreshCw, SearchX, Trash2, Umbrella } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BackLink } from "@/components/back-link";
import { ColorDot, usePhotoUrls } from "@/components/item-photo";
import { Notes, OutfitGrid } from "@/components/outfit";
import { WeatherIcon } from "@/components/weather";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, EmptyState, ErrorMessage, PageHeader, Spinner } from "@/components/ui/layout";
import { CATEGORY_LABELS, OCCASION_LABELS } from "@/lib/catalog";
import { deleteTrip, getTrip, listItems, updateTripPlan } from "@/lib/data";
import { packingList, planTrip } from "@/lib/outfit-engine";
import { formatTripDates } from "@/lib/trips";
import type { Item, Trip } from "@/lib/types";
import { capitalize, formatDayLabel } from "@/lib/utils";
import { describeWeather, getDailyWeather } from "@/lib/weather";

export default function TripPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [packed, setPacked] = useState<string[]>([]);

  const packedKey = `outfit-planner:packed:${id}`;

  useEffect(() => {
    (async () => {
      try {
        const [t, all] = await Promise.all([getTrip(id), listItems()]);
        setTrip(t);
        setItems(all);
        const stored = localStorage.getItem(`outfit-planner:packed:${id}`);
        if (stored) setPacked(JSON.parse(stored) as string[]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "No se pudo cargar el viaje.");
        setTrip(null);
      }
    })();
  }, [id]);

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const toPack = useMemo(() => (trip ? packingList(trip.plan, items) : []), [trip, items]);
  const photoUrls = usePhotoUrls(toPack);

  async function regenerate() {
    if (!trip) return;
    setRegenerating(true);
    setError(null);
    try {
      const [fresh, weather] = await Promise.all([
        listItems(),
        getDailyWeather(trip.latitude, trip.longitude, trip.start_date, trip.end_date),
      ]);
      // Rotate the item order so ties resolve differently and a new combination comes out.
      const shift = Math.floor(Math.random() * Math.max(fresh.length, 1));
      const rotated = [...fresh.slice(shift), ...fresh.slice(0, shift)];
      const { days } = planTrip(rotated, weather, trip.occasion);
      await updateTripPlan(trip.id, days);
      setItems(fresh);
      setTrip({ ...trip, plan: days });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo actualizar el viaje.");
    } finally {
      setRegenerating(false);
    }
  }

  async function remove() {
    if (!trip || !window.confirm(`¿Borrar el viaje a ${trip.city_name}?`)) return;
    setDeleting(true);
    try {
      await deleteTrip(trip.id);
      router.push("/viajes");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo borrar el viaje.");
      setDeleting(false);
    }
  }

  function togglePacked(itemId: string) {
    setPacked((prev) => {
      const next = prev.includes(itemId) ? prev.filter((x) => x !== itemId) : [...prev, itemId];
      localStorage.setItem(packedKey, JSON.stringify(next));
      return next;
    });
  }

  if (trip === undefined && !error) {
    return (
      <>
        <BackLink href="/viajes">Viajes</BackLink>
        <Spinner />
      </>
    );
  }

  if (!trip) {
    return (
      <>
        <BackLink href="/viajes">Viajes</BackLink>
        <ErrorMessage>{error}</ErrorMessage>
        {!error ? (
          <EmptyState
            icon={<SearchX />}
            title="No encontramos este viaje"
            description="Puede que ya lo hayas borrado."
            action={
              <Link href="/viajes" className={buttonVariants()}>
                Volver a viajes
              </Link>
            }
          />
        ) : null}
      </>
    );
  }

  const hasEstimates = trip.plan.some((d) => d.weather.estimated);
  const packedCount = toPack.filter((i) => packed.includes(i.id)).length;

  return (
    <>
      <BackLink href="/viajes">Viajes</BackLink>
      <PageHeader
        title={trip.city_name}
        subtitle={`${formatTripDates(trip.start_date, trip.end_date)} · ${OCCASION_LABELS[trip.occasion]}`}
      />
      <ErrorMessage>{error}</ErrorMessage>

      {hasEstimates ? (
        <p className="mb-5 rounded-2xl bg-soft px-4 py-3 text-sm text-muted">
          Los días marcados como <strong>aproximado</strong> usan el clima del año pasado. Pulsa «Actualizar» cuando se
          acerque la fecha para usar el pronóstico real.
        </p>
      ) : null}

      <ol className="space-y-4">
        {trip.plan.map((day) => {
          const dayItems = day.itemIds.map((i) => byId.get(i)).filter((i): i is Item => Boolean(i));
          const { label } = describeWeather(day.weather.weatherCode);
          return (
            <li key={day.date}>
              <Card className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold">
                      {capitalize(formatDayLabel(day.date, { weekday: "long", day: "numeric", month: "short" }))}
                    </h2>
                    <p className="text-muted">
                      {label}
                      {day.weather.precipitationProbability >= 30 ? (
                        <>
                          {" · "}
                          <Umbrella className="inline size-4 align-[-2px]" aria-hidden /> {day.weather.precipitationProbability}%
                        </>
                      ) : null}
                      {day.weather.estimated ? (
                        <span className="ml-2 rounded-full bg-soft px-2 py-0.5 text-xs font-bold">aproximado</span>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <WeatherIcon code={day.weather.weatherCode} className="size-8 text-accent" />
                    <span className="text-right leading-tight">
                      <span className="block text-xl font-bold">{Math.round(day.weather.tempMax)}°</span>
                      <span className="block text-sm text-muted">{Math.round(day.weather.tempMin)}°</span>
                    </span>
                  </div>
                </div>
                {dayItems.length ? (
                  <OutfitGrid items={dayItems} photoUrls={photoUrls} compact />
                ) : (
                  <p className="text-muted">No hay suficientes prendas para este día.</p>
                )}
                <Notes notes={day.notes} />
              </Card>
            </li>
          );
        })}
      </ol>

      <Button variant="secondary" className="mt-5" onClick={regenerate} loading={regenerating}>
        {!regenerating && <RefreshCw />}
        Actualizar clima y outfits
      </Button>

      <section className="mt-10">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
            <Luggage className="size-6 text-accent" aria-hidden />
            Para la maleta
          </h2>
          {toPack.length ? (
            <span className="text-muted">
              {packedCount} de {toPack.length}
            </span>
          ) : null}
        </div>
        {toPack.length ? (
          <ul className="divide-y divide-line rounded-3xl border border-line bg-surface">
            {toPack.map((item) => {
              const isPacked = packed.includes(item.id);
              return (
                <li key={item.id}>
                  <label className="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-3">
                    <input
                      type="checkbox"
                      checked={isPacked}
                      onChange={() => togglePacked(item.id)}
                      className="size-6 shrink-0 accent-[var(--color-accent)]"
                    />
                    <span className={isPacked ? "flex-1 text-muted line-through" : "flex-1"}>
                      <span className="flex items-center gap-2 font-bold">
                        <ColorDot color={item.color} />
                        {item.name}
                      </span>
                      <span className="text-sm text-muted">{CATEGORY_LABELS[item.category]}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-muted">Añade prendas a tu armario para generar la lista.</p>
        )}
      </section>

      <Button variant="ghost" className="mt-10 text-danger" onClick={remove} loading={deleting}>
        {!deleting && <Trash2 />}
        Borrar viaje
      </Button>
    </>
  );
}
