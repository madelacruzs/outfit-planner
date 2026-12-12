"use client";

import { LogOut, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackLink } from "@/components/back-link";
import { CityPicker } from "@/components/city-picker";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { ErrorMessage, PageHeader, Spinner } from "@/components/ui/layout";
import { getProfile, saveProfile } from "@/lib/data";
import { createClient } from "@/lib/supabase/client";
import type { Place, Profile } from "@/lib/types";

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [email, setEmail] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [city, setCity] = useState<Place | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [p, session] = await Promise.all([getProfile(), createClient().auth.getSession()]);
        setProfile(p);
        setEmail(session.data.session?.user.email ?? null);
        setName(p?.display_name ?? "");
        if (p?.city_name && p.latitude != null && p.longitude != null) {
          setCity({ name: p.city_name, country: p.country, latitude: p.latitude, longitude: p.longitude });
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "No se pudo cargar tu perfil.");
        setProfile(null);
      }
    })();
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await saveProfile({
        display_name: name.trim() || null,
        city_name: city?.name ?? null,
        country: city?.country ?? null,
        latitude: city?.latitude ?? null,
        longitude: city?.longitude ?? null,
      });
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      <BackLink href="/">Hoy</BackLink>
      <PageHeader title="Mi perfil" subtitle={email ?? undefined} />
      {profile === undefined ? (
        <Spinner />
      ) : (
        <form onSubmit={onSubmit} className="space-y-6">
          <Field label="Tu nombre" htmlFor="name">
            <Input
              id="name"
              autoComplete="given-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
            />
          </Field>
          <div>
            <p className="mb-2 text-base font-bold">Tu ciudad</p>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 py-3 text-left hover:border-ink/30"
            >
              <MapPin className="size-6 shrink-0 text-accent" aria-hidden />
              <span className="flex-1">
                {city ? (
                  <span className="font-bold">
                    {city.name}
                    {city.country ? <span className="font-normal text-muted">, {city.country}</span> : null}
                  </span>
                ) : (
                  <span className="text-muted">Elegir ciudad</span>
                )}
              </span>
              <span className="text-sm font-bold text-accent">Cambiar</span>
            </button>
          </div>
          <ErrorMessage>{error}</ErrorMessage>
          {saved ? (
            <p role="status" className="rounded-2xl bg-accent-soft px-4 py-3 font-bold">
              Cambios guardados
            </p>
          ) : null}
          <Button type="submit" loading={saving}>
            Guardar
          </Button>
        </form>
      )}

      <div className="mt-12 border-t border-line pt-6">
        <Button variant="secondary" onClick={signOut}>
          <LogOut />
          Cerrar sesión
        </Button>
      </div>

      <CityPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(place) => {
          setCity(place);
          setSaved(false);
          setPickerOpen(false);
        }}
      />
    </>
  );
}
