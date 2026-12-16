"use client";

import { MailCheck } from "lucide-react";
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

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    setLoading(true);
    setError(null);
    const { data, error } = await createClient().auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { display_name: name.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);
    if (error) return setError(translateAuthError(error.message));
    if (data.session) {
      router.replace("/");
      router.refresh();
    } else {
      setCheckEmail(true);
    }
  }

  if (checkEmail) {
    return (
      <div className="space-y-4 text-center">
        <MailCheck className="mx-auto size-12 text-accent" aria-hidden />
        <h1 className="font-display text-2xl font-semibold">Revisa tu correo</h1>
        <p className="text-muted">
          Te hemos enviado un enlace a <strong className="text-ink">{email}</strong>. Ábrelo para activar tu cuenta.
        </p>
        <Link href="/login" className="inline-block font-bold text-accent underline-offset-4 hover:underline">
          Volver a entrar
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <h1 className="font-display text-2xl font-semibold">Crear cuenta</h1>
      <Field label="Tu nombre" htmlFor="name">
        <Input id="name" autoComplete="given-name" required value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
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
      <Field label="Contraseña" htmlFor="password" hint="Al menos 8 caracteres.">
        <PasswordInput
          id="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <ErrorMessage>{error}</ErrorMessage>
      <Button type="submit" loading={loading}>
        Crear cuenta
      </Button>
      <SocialLogin />
      <p className="pt-2 text-center text-muted">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-bold text-accent underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}
