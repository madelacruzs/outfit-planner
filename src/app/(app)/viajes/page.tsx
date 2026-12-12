"use client";

import { ChevronRight, Luggage, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, ErrorMessage, PageHeader, Spinner } from "@/components/ui/layout";
import { OCCASION_LABELS } from "@/lib/catalog";
import { listTrips } from "@/lib/data";
import type { Trip } from "@/lib/types";
import { toISODate } from "@/lib/utils";
import { formatTripDates } from "@/lib/trips";

export default function TripsPage() {
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listTrips()
      .then(setTrips)
      .catch((e: Error) => setError(e.message));
  }, []);

  const today = toISODate(new Date());
  const upcoming = trips?.filter((t) => t.end_date >= today) ?? [];
  const past = trips?.filter((t) => t.end_date < today).reverse() ?? [];

  return (
    <>
      <PageHeader
        title="Viajes"
        subtitle="Prepara la maleta según el clima de tu destino"
        action={
          trips?.length ? (
            <Link href="/viajes/nuevo" className={buttonVariants({ size: "md" })}>
              <Plus />
              Nuevo
            </Link>
          ) : null
        }
      />
      <ErrorMessage>{error}</ErrorMessage>
      {!trips && !error ? (
        <Spinner />
      ) : trips && trips.length === 0 ? (
        <EmptyState
          icon={<Luggage />}
          title="¿Te vas de viaje?"
          description="Dinos a dónde y cuándo, y te proponemos un outfit para cada día y la lista de lo que meter en la maleta."
          action={
            <Link href="/viajes/nuevo" className={buttonVariants()}>
              <Plus />
              Planear un viaje
            </Link>
          }
        />
      ) : trips ? (
        <div className="space-y-8">
          <TripList title="Próximos" trips={upcoming} />
          <TripList title="Anteriores" trips={past} />
        </div>
      ) : null}
    </>
  );
}

function TripList({ title, trips }: { title: string; trips: Trip[] }) {
  if (trips.length === 0) return null;
  return (
    <section>
      <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">{title}</h2>
      <ul className="space-y-3">
        {trips.map((trip) => (
          <li key={trip.id}>
            <Link
              href={`/viajes/${trip.id}`}
              className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 shadow-sm hover:border-ink/30"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Luggage className="size-6" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-xl font-semibold">{trip.city_name}</span>
                <span className="block text-muted">
                  {formatTripDates(trip.start_date, trip.end_date)} · {OCCASION_LABELS[trip.occasion]}
                </span>
              </span>
              <ChevronRight className="size-6 shrink-0 text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
