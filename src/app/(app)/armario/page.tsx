"use client";

import { Plus, Shirt } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ColorDot, ItemPhoto, usePhotoUrls } from "@/components/item-photo";
import { buttonVariants } from "@/components/ui/button";
import { Chips } from "@/components/ui/choice";
import { EmptyState, ErrorMessage, PageHeader, Spinner } from "@/components/ui/layout";
import { CATEGORY_LABELS } from "@/lib/catalog";
import { listItems } from "@/lib/data";
import { CATEGORIES, type Category, type Item } from "@/lib/types";

type Filter = Category | "all";

export default function WardrobePage() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    listItems()
      .then(setItems)
      .catch((e: Error) => setError(e.message));
  }, []);

  const counts = useMemo(() => {
    const result: Partial<Record<Category, number>> = {};
    for (const item of items ?? []) result[item.category] = (result[item.category] ?? 0) + 1;
    return result;
  }, [items]);

  const visible = useMemo(
    () => (items ?? []).filter((i) => filter === "all" || i.category === filter),
    [items, filter],
  );
  const photoUrls = usePhotoUrls(visible);

  const filterOptions: { value: Filter; label: string }[] = [
    { value: "all", label: `Todo (${items?.length ?? 0})` },
    ...CATEGORIES.filter((c) => counts[c]).map((c) => ({ value: c, label: `${CATEGORY_LABELS[c]} (${counts[c]})` })),
  ];

  return (
    <>
      <PageHeader
        title="Mi armario"
        subtitle={items ? `${items.length} ${items.length === 1 ? "prenda" : "prendas"}` : undefined}
        action={
          items?.length ? (
            <Link href="/armario/nueva" className={buttonVariants({ size: "md" })}>
              <Plus />
              Añadir
            </Link>
          ) : null
        }
      />

      <ErrorMessage>{error}</ErrorMessage>

      {!items && !error ? (
        <Spinner />
      ) : items && items.length === 0 ? (
        <EmptyState
          icon={<Shirt />}
          title="Empecemos tu armario"
          description="Haz una foto a cada prenda y calzado. Te llevará un minuto por prenda y solo se hace una vez."
          action={
            <Link href="/armario/nueva" className={buttonVariants()}>
              <Plus />
              Añadir prenda
            </Link>
          }
        />
      ) : items ? (
        <>
          <div className="-mx-5 mb-5 overflow-x-auto px-5 pb-1">
            <div className="w-max">
              <Chips
                ariaLabel="Filtrar por tipo"
                options={filterOptions}
                selected={[filter]}
                onToggle={setFilter}
              />
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-4">
            {visible.map((item) => (
              <li key={item.id}>
                <Link href={`/armario/${item.id}`} className="block rounded-2xl focus-visible:outline-offset-4">
                  <ItemPhoto item={item} url={item.photo_path ? photoUrls[item.photo_path] : undefined} />
                  <p className="mt-2 flex items-center gap-2 px-1 font-bold leading-tight">
                    <ColorDot color={item.color} />
                    <span className="truncate">{item.name}</span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
