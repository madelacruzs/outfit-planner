"use client";

import { MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackLink } from "@/components/back-link";
import { CityPicker } from "@/components/city-picker";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/choice";
import { Field, FieldSet, Input } from "@/components/ui/input";
import { ErrorMessage, PageHeader } from "@/components/ui/layout";
import { OCCASION_LABELS } from "@/lib/catalog";
import { createTrip, listItems } from "@/lib/data";
import { planTrip } from "@/lib/outfit-engine";
import { MAX_TRIP_DAYS } from "@/lib/trips";
import { OCCASIONS, type Occasion, type Place } from "@/lib/types";
import { addDays, toISODate } from "@/lib/utils";
import { formatPlace, getDailyWeather, tripLengthDays } from "@/lib/weather";

export default function NewTripPage() {
  const router = useRouter();
  const today = toISODate(new Date());
  const [place, setPlace] = useState<Place | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [start, setStart] = useState(addDays(today, 1));
  const [end, setEnd] = useState(addDays(today, 4));
  const [occasion, setOccasion] = useState<Occasion>("casual");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const length = start && end && end >= start ? tripLengthDays(start, end) : 0;

  function changeStart(value: string) {
    setStart(value);
    if (value && (!end || end < value)) setEnd(value);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!place) return setError("Elige a qué ciudad vas.");
    if (!start || !end || end < start) return setError("Revisa las fechas: la vuelta debe ser después de la ida.");
    if (length > MAX_TRIP_DAYS) return setError(`El viaje puede durar como máximo ${MAX_TRIP_DAYS} días.`);

    setLoading(true);
    try {
      const [items, weather] = await Promise.all([
        listItems(),
        getDailyWeather(place.latitude, place.longitude, start, end),
      ]);
      const { days } = planTrip(items, weather, occasion);
      const trip = await createTrip({
        city_name: place.name,
        country: place.country,
        latitude: place.latitude,
        longitude: place.longitude,
        start_date: start,
        end_date: end,
        occasion,
        plan: days,
      });
      router.push(`/viajes/${trip.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear el viaje.");
      setLoading(false);
    }
  }

  return (
    <>
      <BackLink href="/viajes">Viajes</BackLink>
      <PageHeader title="Nuevo viaje" />
      <form onSubmit={onSubmit} className="space-y-7">
        <div>
          <p className="mb-2 text-base font-bold">¿A dónde vas?</p>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 py-3 text-left hover:border-ink/30"
          >
            <MapPin className="size-6 shrink-0 text-accent" aria-hidden />
            <span className={place ? "font-bold" : "text-muted"}>{place ? formatPlace(place) : "Buscar ciudad"}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Ida" htmlFor="start">
            <Input id="start" type="date" min={today} value={start} onChange={(e) => changeStart(e.target.value)} required />
          </Field>
          <Field label="Vuelta" htmlFor="end">
            <Input
              id="end"
              type="date"
              min={start || today}
              max={start ? addDays(start, MAX_TRIP_DAYS - 1) : undefined}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              required
            />
          </Field>
        </div>
        {length > 0 ? (
          <p className="-mt-3 text-muted">
            {length} {length === 1 ? "día" : "días"}
          </p>
        ) : null}

        <FieldSet legend="¿Qué tipo de viaje?">
          <Chips
            ariaLabel="Tipo de viaje"
            options={OCCASIONS.map((o) => ({ value: o, label: OCCASION_LABELS[o] }))}
            selected={[occasion]}
            onToggle={setOccasion}
          />
        </FieldSet>

        <ErrorMessage>{error}</ErrorMessage>
        <Button type="submit" loading={loading}>
          Preparar outfits
        </Button>
        <p className="text-center text-sm text-muted">
          Para fechas lejanas usamos el clima del año pasado como referencia.
        </p>
      </form>

      <CityPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(p) => {
          setPlace(p);
          setPickerOpen(false);
        }}
        allowCurrentLocation={false}
        title="¿A dónde vas?"
      />
    </>
  );
}
