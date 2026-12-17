"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PasswordInput } from "@/components/password-input";
import { SocialLogin } from "@/components/social-login";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { ErrorMessage } from "@/components/ui/layout";
import { translateAuthError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

const CALLBACK_ERRORS: Record<string, string> = {
  link: "El enlace no es válido o ha caducado. Vuelve a intentarlo.",
  oauth: "No se pudo entrar con esa cuenta. Vuelve a intentarlo.",
};

export function LoginForm({ next, callbackError }: { next: string; callbackError?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    (callbackError && CALLBACK_ERRORS[callbackError]) || null,
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setError(translateAuthError(error.message));
      setLoading(false);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <h1 className="font-display text-2xl font-semibold">Entrar</h1>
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
      <Field label="Contraseña" htmlFor="password">
        <PasswordInput
          id="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <ErrorMessage>{error}</ErrorMessage>
      <Button type="submit" loading={loading}>
        Entrar
      </Button>
      <SocialLogin next={next} />
      <div className="flex flex-col items-center gap-3 pt-2 text-base">
        <Link href="/recuperar" className="font-bold text-accent underline-offset-4 hover:underline">
          He olvidado mi contraseña
        </Link>
        <p className="text-muted">
          ¿No tienes cuenta?{" "}
          <Link href="/registro" className="font-bold text-accent underline-offset-4 hover:underline">
            Crear cuenta
          </Link>
        </p>
      </div>
    </form>
  );
}
