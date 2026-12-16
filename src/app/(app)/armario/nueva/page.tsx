import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";
import { ItemForm } from "@/components/item-form";
import { PageHeader } from "@/components/ui/layout";
import { isAiConfigured } from "@/lib/ai/azure";

export const metadata: Metadata = { title: "Nueva prenda" };

export default function NewItemPage() {
  return (
    <>
      <BackLink href="/armario">Armario</BackLink>
      <PageHeader title="Nueva prenda" />
      <ItemForm aiEnabled={isAiConfigured} />
    </>
  );
}
