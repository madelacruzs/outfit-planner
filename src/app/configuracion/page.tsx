import type { Metadata } from "next";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Configuración" };

const steps = [
  <>
    Crea un proyecto gratuito en <strong>supabase.com</strong>.
  </>,
  <>
    En <strong>SQL Editor</strong>, pega y ejecuta el contenido de <code>supabase/migrations/0001_init.sql</code>.
  </>,
  <>
    En <strong>Authentication → URL Configuration</strong>, pon la dirección de esta web como <em>Site URL</em> y añade{" "}
    <code>/auth/callback</code> a las <em>Redirect URLs</em>.
  </>,
  <>
    Copia la <em>Project URL</em> y la <em>publishable key</em> (Project Settings → API Keys) en las variables{" "}
    <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (archivo{" "}
    <code>.env.local</code> o variables de entorno de Vercel).
  </>,
  <>Reinicia el servidor o vuelve a desplegar.</>,
];

export default function SetupPage() {
  return (
    <main className="mx-auto w-full max-w-lg px-5 py-10">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Falta un paso</h1>
      {isSupabaseConfigured ? (
        <>
          <p className="mt-3 text-lg text-muted">Todo está configurado correctamente.</p>
          <Link href="/" className={buttonVariants({ className: "mt-8" })}>
            Ir a la app
          </Link>
        </>
      ) : (
        <>
          <p className="mt-3 text-lg text-muted">
            La app necesita una base de datos de Supabase para guardar tu armario. Solo hay que hacerlo una vez:
          </p>
          <ol className="mt-8 space-y-5">
            {steps.map((step, i) => (
              <li key={i} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-bold text-white">
                  {i + 1}
                </span>
                <p className="pt-1 leading-relaxed [&_code]:rounded [&_code]:bg-soft [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.9em]">
                  {step}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-muted">Las instrucciones completas están en el README del proyecto.</p>
        </>
      )}
    </main>
  );
}
