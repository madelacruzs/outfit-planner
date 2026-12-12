"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { ErrorMessage } from "@/components/ui/layout";
import { translateAuthError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

export default function RecoverPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/actualizar-contrasena`,
    });
    setLoading(false);
    if (error) return setError(translateAuthError(error.message));
    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <MailCheck className="mx-auto size-12 text-accent" aria-hidden />
        <h1 className="font-display text-2xl font-semibold">Revisa tu correo</h1>
        <p className="text-muted">
          Si existe una cuenta con <strong className="text-ink">{email}</strong>, recibirás un enlace para elegir una
          contraseña nueva.
        </p>
        <Link href="/login" className="inline-block font-bold text-accent underline-offset-4 hover:underline">
          Volver a entrar
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <h1 className="font-display text-2xl font-semibold">Recuperar contraseña</h1>
      <p className="text-muted">Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.</p>
      <Field label="Correo electrónico" htmlFor="email">
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <ErrorMessage>{error}</ErrorMessage>
      <Button type="submit" loading={loading}>
        Enviar enlace
      </Button>
      <p className="pt-2 text-center">
        <Link href="/login" className="font-bold text-accent underline-offset-4 hover:underline">
          Volver a entrar
        </Link>
      </p>
    </form>
  );
}
