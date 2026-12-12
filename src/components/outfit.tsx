"use client";

import { Info } from "lucide-react";
import { ItemPhoto } from "@/components/item-photo";
import { CATEGORY_LABELS } from "@/lib/catalog";
import type { Item } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Large photo grid of the pieces of an outfit. */
export function OutfitGrid({
  items,
  photoUrls,
  compact = false,
}: {
  items: Item[];
  photoUrls: Record<string, string>;
  compact?: boolean;
}) {
  return (
    <ul className={cn("grid gap-3", compact ? "grid-cols-4" : "grid-cols-2")}>
      {items.map((item) => (
        <li key={item.id}>
          <ItemPhoto item={item} url={item.photo_path ? photoUrls[item.photo_path] : undefined} />
          {!compact ? (
            <div className="mt-2 px-1">
              <p className="truncate font-bold leading-tight">{item.name}</p>
              <p className="text-sm text-muted">{CATEGORY_LABELS[item.category]}</p>
            </div>
          ) : (
            <p className="mt-1 truncate px-0.5 text-xs text-muted">{item.name}</p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Notes({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <ul className="space-y-2">
      {notes.map((note) => (
        <li key={note} className="flex items-start gap-2 rounded-2xl bg-soft px-4 py-3 text-base">
          <Info className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
          <span>{note}</span>
        </li>
      ))}
    </ul>
  );
}
