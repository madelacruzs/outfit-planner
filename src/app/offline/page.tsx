import { WifiOff } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sin conexión" };

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent">
        <WifiOff className="size-8" aria-hidden />
      </span>
      <h1 className="font-display text-3xl font-semibold">Sin conexión</h1>
      <p className="mt-3 text-lg text-muted">
        Necesitas internet para consultar el clima y tu armario. Vuelve a intentarlo cuando tengas conexión.
      </p>
      {/* Full page reload on purpose, so the service worker retries the network. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/"
        className="mt-8 inline-flex h-14 items-center justify-center rounded-2xl bg-accent px-8 text-lg font-bold text-white"
      >
        Reintentar
      </a>
    </main>
  );
}
