"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BackLink } from "@/components/back-link";
import { ItemForm } from "@/components/item-form";
import { usePhotoUrls } from "@/components/item-photo";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, ErrorMessage, PageHeader, Spinner } from "@/components/ui/layout";
import { getItem } from "@/lib/data";
import type { Item } from "@/lib/types";
import Link from "next/link";
import { SearchX } from "lucide-react";

export default function EditItemPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Item | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getItem(id)
      .then(setItem)
      .catch((e: Error) => setError(e.message));
  }, [id]);

  const photoUrls = usePhotoUrls(item ? [item] : []);

  return (
    <>
      <BackLink href="/armario">Armario</BackLink>
      <PageHeader title="Editar prenda" />
      <ErrorMessage>{error}</ErrorMessage>
      {item === undefined && !error ? (
        <Spinner />
      ) : item === null ? (
        <EmptyState
          icon={<SearchX />}
          title="No encontramos esta prenda"
          description="Puede que ya la hayas borrado."
          action={
            <Link href="/armario" className={buttonVariants()}>
              Volver al armario
            </Link>
          }
        />
      ) : item ? (
        <ItemForm key={item.id} item={item} photoUrl={item.photo_path ? photoUrls[item.photo_path] : undefined} />
      ) : null}
    </>
  );
}
