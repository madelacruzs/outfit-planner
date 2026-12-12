"use client";

import { Footprints, Gem, Shirt, Wind } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getColor } from "@/lib/catalog";
import { getPhotoUrls } from "@/lib/data";
import type { Category, Item } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Loads signed URLs for the photos of the given items. */
export function usePhotoUrls(items: Pick<Item, "photo_path">[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = useMemo(
    () =>
      items
        .map((i) => i.photo_path)
        .filter(Boolean)
        .sort()
        .join("|"),
    [items],
  );

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    getPhotoUrls(key.split("|")).then((result) => {
      if (!cancelled) setUrls((prev) => ({ ...prev, ...result }));
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return urls;
}

const CATEGORY_ICONS: Record<Category, typeof Shirt> = {
  top: Shirt,
  bottom: Shirt,
  dress: Shirt,
  outerwear: Wind,
  shoes: Footprints,
  accessory: Gem,
};

export function ItemPhoto({
  item,
  url,
  className,
}: {
  item: Pick<Item, "name" | "category" | "color" | "photo_path">;
  url?: string;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[item.category];
  return (
    <div className={cn("photo-backdrop relative aspect-square overflow-hidden rounded-2xl", className)}>
      {url ? (
        // Signed URLs from private storage; next/image optimization adds no value here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={item.name} className="absolute inset-0 size-full object-contain p-3" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="flex size-16 items-center justify-center rounded-full border border-black/10 text-white/90 [&_svg]:size-8"
            style={{ background: getColor(item.color).hex }}
            aria-hidden
          >
            <Icon className="drop-shadow" />
          </span>
          <span className="sr-only">{item.name}</span>
        </div>
      )}
    </div>
  );
}

export function ColorDot({ color, className }: { color: string; className?: string }) {
  const option = getColor(color);
  return (
    <span
      title={option.label}
      className={cn("inline-block size-4 shrink-0 rounded-full border border-black/15", className)}
      style={{ background: option.hex }}
    />
  );
}
