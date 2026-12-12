"use client";

import { Camera, ImagePlus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ItemPhoto } from "@/components/item-photo";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Chips, Switch } from "@/components/ui/choice";
import { Field, FieldSet, Input } from "@/components/ui/input";
import { ErrorMessage } from "@/components/ui/layout";
import {
  CATEGORY_HINTS,
  CATEGORY_LABELS,
  COLORS,
  getColor,
  OCCASION_LABELS,
  WARMTH_HINTS,
  WARMTH_LABELS,
} from "@/lib/catalog";
import { createItem, deleteItem, deletePhoto, updateItem, uploadPhoto } from "@/lib/data";
import { prepareImage, removeImageBackground } from "@/lib/image";
import { CATEGORIES, OCCASIONS, type Category, type Item, type Occasion, type Warmth } from "@/lib/types";
import { cn } from "@/lib/utils";

const REMOVE_BG_KEY = "outfit-planner:remove-bg";
const noopSubscribe = () => () => {};

export function ItemForm({ item, photoUrl }: { item?: Item; photoUrl?: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState<Category | null>(item?.category ?? null);
  const [color, setColor] = useState<string | null>(item?.color ?? null);
  const [warmth, setWarmth] = useState<Warmth>(item?.warmth ?? 3);
  const [occasions, setOccasions] = useState<Occasion[]>(item?.occasions ?? ["casual"]);
  const [waterproof, setWaterproof] = useState(item?.waterproof ?? false);

  const storedRemoveBg = useSyncExternalStore(
    noopSubscribe,
    () => localStorage.getItem(REMOVE_BG_KEY) !== "0",
    () => true,
  );
  const [removeBgChoice, setRemoveBgChoice] = useState<boolean | null>(null);
  const removeBg = removeBgChoice ?? storedRemoveBg;
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);
  const [processing, setProcessing] = useState<number | null>(null);
  const [photoNote, setPhotoNote] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  function showPhoto(blob: Blob) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = URL.createObjectURL(blob);
    setPhoto(blob);
    setPreview(previewRef.current);
  }

  async function processPhoto(file: File, withRemoval: boolean) {
    setPhotoNote(null);
    setProcessing(0);
    try {
      let source: Blob = file;
      if (withRemoval) {
        try {
          source = await removeImageBackground(file, (p) => setProcessing(p));
        } catch (e) {
          console.error(e);
          setPhotoNote("No pudimos quitar el fondo; usaremos la foto original.");
        }
      }
      showPhoto(await prepareImage(source));
    } catch (e) {
      console.error(e);
      setError("No se pudo leer la foto. Prueba con otra imagen.");
    } finally {
      setProcessing(null);
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSourceFile(file);
    void processPhoto(file, removeBg);
  }

  function toggleRemoveBg(value: boolean) {
    setRemoveBgChoice(value);
    localStorage.setItem(REMOVE_BG_KEY, value ? "1" : "0");
    if (sourceFile) void processPhoto(sourceFile, value);
  }

  function toggleOccasion(value: Occasion) {
    setOccasions((prev) => (prev.includes(value) ? prev.filter((o) => o !== value) : [...prev, value]));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!category) return setError("Elige qué tipo de prenda es.");
    if (!color) return setError("Elige el color principal.");
    if (occasions.length === 0) return setError("Elige al menos una ocasión.");

    setSaving(true);
    try {
      const finalName = name.trim() || `${CATEGORY_LABELS[category]} ${getColor(color).label.toLowerCase()}`;
      const canBeWaterproof = category === "outerwear" || category === "shoes";
      const values = {
        name: finalName.slice(0, 80),
        category,
        color,
        warmth,
        occasions,
        waterproof: canBeWaterproof && waterproof,
      };
      const newPhotoPath = photo ? await uploadPhoto(photo) : undefined;

      if (item) {
        await updateItem(item.id, { ...values, ...(newPhotoPath ? { photo_path: newPhotoPath } : {}) });
        if (newPhotoPath && item.photo_path) await deletePhoto(item.photo_path);
      } else {
        await createItem({ ...values, photo_path: newPhotoPath ?? null });
      }
      router.push("/armario");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!item || !window.confirm(`¿Borrar "${item.name}" de tu armario?`)) return;
    setDeleting(true);
    try {
      await deleteItem(item);
      router.push("/armario");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo borrar.");
      setDeleting(false);
    }
  }

  const showWaterproof = category === "outerwear" || category === "shoes";
  const busy = processing !== null;

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      {/* Foto */}
      <section className="space-y-3">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={onFileChange}
          aria-label="Foto de la prenda"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="group relative block w-full overflow-hidden rounded-3xl border-2 border-dashed border-line bg-surface text-left disabled:cursor-wait"
        >
          {preview || photoUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview ?? photoUrl}
                alt="Vista previa de la prenda"
                className="photo-backdrop aspect-square w-full object-contain p-4"
              />
              {!busy ? (
                <span className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full bg-ink/80 px-4 py-2 text-sm font-bold text-white">
                  <Camera className="size-4" aria-hidden />
                  Cambiar foto
                </span>
              ) : null}
            </>
          ) : item ? (
            <ItemPhoto item={item} className="rounded-none" />
          ) : (
            <span className="flex aspect-[4/3] flex-col items-center justify-center gap-3 p-6 text-center">
              <span className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent">
                <ImagePlus className="size-8" aria-hidden />
              </span>
              <span className="text-lg font-bold">Hacer o elegir una foto</span>
              <span className="text-sm text-muted">Mejor sobre una superficie lisa y con buena luz</span>
            </span>
          )}
          {busy ? (
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-canvas/85 p-6 text-center">
              <span className="size-10 animate-spin rounded-full border-4 border-line border-t-accent" aria-hidden />
              <span className="font-bold">{removeBg ? "Quitando el fondo…" : "Preparando la foto…"}</span>
              {removeBg ? (
                <>
                  <span className="h-2 w-48 overflow-hidden rounded-full bg-line">
                    <span
                      className="block h-full bg-accent transition-[width]"
                      style={{ width: `${Math.round((processing ?? 0) * 100)}%` }}
                    />
                  </span>
                  <span className="text-sm text-muted">La primera vez tarda un poco más.</span>
                </>
              ) : null}
            </span>
          ) : null}
        </button>
        <Switch
          checked={removeBg}
          onChange={toggleRemoveBg}
          label="Quitar el fondo automáticamente"
          hint="Se hace en tu teléfono; la foto no se envía a nadie más."
        />
        {photoNote ? <p className="text-sm text-muted">{photoNote}</p> : null}
      </section>

      <FieldSet legend="¿Qué es?">
        <ChoiceGroup
          name="category"
          value={category}
          onChange={setCategory}
          options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c], hint: CATEGORY_HINTS[c] }))}
        />
      </FieldSet>

      <FieldSet legend="Color principal">
        <div role="radiogroup" aria-label="Color principal" className="grid grid-cols-4 gap-2">
          {COLORS.map((c) => {
            const selected = color === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setColor(c.id)}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-2xl border-2 px-1 py-2.5 text-xs font-bold leading-tight",
                  selected ? "border-accent bg-accent-soft" : "border-transparent hover:bg-soft",
                )}
              >
                <span
                  className={cn("size-10 rounded-full border border-black/15", selected && "ring-2 ring-accent ring-offset-2")}
                  style={{ background: c.hex }}
                  aria-hidden
                />
                {c.label}
              </button>
            );
          })}
        </div>
      </FieldSet>

      <FieldSet legend="¿Cuánto abriga?">
        <div role="radiogroup" aria-label="Nivel de abrigo" className="grid grid-cols-5 gap-2">
          {([1, 2, 3, 4, 5] as Warmth[]).map((level) => (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={warmth === level}
              aria-label={WARMTH_LABELS[level]}
              onClick={() => setWarmth(level)}
              className={cn(
                "flex h-14 flex-col items-center justify-center rounded-2xl border-2 text-lg font-bold",
                warmth === level ? "border-accent bg-accent text-white" : "border-line bg-surface hover:border-ink/30",
              )}
            >
              {level}
            </button>
          ))}
        </div>
        <p className="mt-3 rounded-2xl bg-soft px-4 py-3">
          <strong>{WARMTH_LABELS[warmth]}:</strong> <span className="text-muted">{WARMTH_HINTS[warmth]}</span>
        </p>
      </FieldSet>

      <FieldSet legend="¿Para qué ocasiones?" hint="Puedes elegir varias.">
        <Chips
          ariaLabel="Ocasiones"
          options={OCCASIONS.map((o) => ({ value: o, label: OCCASION_LABELS[o] }))}
          selected={occasions}
          onToggle={toggleOccasion}
        />
      </FieldSet>

      {showWaterproof ? (
        <Switch
          checked={waterproof}
          onChange={setWaterproof}
          label="Sirve para la lluvia"
          hint="Impermeable o resistente al agua"
        />
      ) : null}

      <Field label="Nombre (opcional)" htmlFor="name" hint="Por ejemplo: Blusa blanca de lino">
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="off" />
      </Field>

      <ErrorMessage>{error}</ErrorMessage>

      <div className="space-y-3">
        <Button type="submit" loading={saving} disabled={busy || deleting}>
          {item ? "Guardar cambios" : "Guardar prenda"}
        </Button>
        {item ? (
          <Button type="button" variant="danger" onClick={onDelete} loading={deleting} disabled={saving}>
            {!deleting && <Trash2 />}
            Borrar prenda
          </Button>
        ) : null}
      </div>
    </form>
  );
}
