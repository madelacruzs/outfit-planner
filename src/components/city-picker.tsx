"use client";

import { LocateFixed, MapPin, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorMessage } from "@/components/ui/layout";
import type { Place } from "@/lib/types";
import { formatPlace, searchPlaces } from "@/lib/weather";

/** Full-screen city search, designed for large touch targets. */
export function CityPicker({
  open,
  onClose,
  onSelect,
  allowCurrentLocation = true,
  title = "Elige una ciudad",
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (place: Place) => void;
  allowCurrentLocation?: boolean;
  title?: string;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (q.length < 2) {
        setResults([]);
        return;
      }
      setSearching(true);
      setError(null);
      try {
        setResults(await searchPlaces(q, controller.signal));
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Error al buscar.");
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function locateMe() {
    if (!("geolocation" in navigator)) {
      setError("Tu dispositivo no permite obtener la ubicaciÃ³n.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onSelect({
          name: "Mi ubicaciÃ³n",
          country: null,
          latitude: Math.round(pos.coords.latitude * 1000) / 1000,
          longitude: Math.round(pos.coords.longitude * 1000) / 1000,
        });
      },
      () => {
        setLocating(false);
        setError("No pudimos obtener tu ubicaciÃ³n. Busca tu ciudad por nombre.");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 overflow-y-auto bg-canvas">
      <div className="mx-auto max-w-lg px-5 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold">{title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Cerrar">
            <X />
          </Button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <Input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Escribe una ciudadâ€¦"
            aria-label="Buscar ciudad"
            className="pl-12"
            autoComplete="off"
          />
        </div>

        {allowCurrentLocation ? (
          <Button variant="secondary" className="mt-3" onClick={locateMe} loading={locating}>
            {!locating && <LocateFixed />}
            Usar mi ubicaciÃ³n actual
          </Button>
        ) : null}

        <div className="mt-4 space-y-2" aria-live="polite">
          <ErrorMessage>{error}</ErrorMessage>
          {searching && results.length === 0 ? <p className="px-1 text-muted">Buscandoâ€¦</p> : null}
          {!searching && query.trim().length >= 2 && results.length === 0 && !error ? (
            <p className="px-1 text-muted">No encontramos esa ciudad. Revisa cÃ³mo estÃ¡ escrita.</p>
          ) : null}
          <ul className="space-y-2">
            {results.map((place) => (
              <li key={`${place.latitude},${place.longitude}`}>
                <button
                  type="button"
                  onClick={() => onSelect(place)}
                  className="flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 py-3 text-left hover:border-accent"
                >
                  <MapPin className="size-5 shrink-0 text-accent" aria-hidden />
                  <span>
                    <span className="block text-lg font-bold">{place.name}</span>
                    <span className="block text-sm text-muted">{formatPlace({ ...place, name: "" }).replace(/^, /, "")}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
