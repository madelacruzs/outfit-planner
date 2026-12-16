"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/layout";
import { translateAuthError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

type Provider = "google" | "azure";

const PROVIDERS: { id: Provider; label: string; icon: React.ReactNode }[] = [
  { id: "google", label: "Continuar con Google", icon: <GoogleIcon /> },
  { id: "azure", label: "Continuar con Microsoft", icon: <MicrosoftIcon /> },
];

/** Google / Microsoft sign-in buttons; only providers enabled in Supabase are shown. */
export function SocialLogin({ next = "/" }: { next?: string }) {
  const [enabled, setEnabled] = useState<Provider[]>([]);
  const [pending, setPending] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY }, signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((settings: { external?: Record<string, boolean> } | null) =>
        setEnabled(PROVIDERS.filter((p) => settings?.external?.[p.id]).map((p) => p.id)),
      )
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function signIn(provider: Provider) {
    setPending(provider);
    setError(null);
    const { error } = await createClient().auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        // Microsoft does not return the email address unless it is requested explicitly.
        scopes: provider === "azure" ? "email" : undefined,
      },
    });
    if (error) {
      setError(translateAuthError(error.message));
      setPending(null);
    }
  }

  const providers = PROVIDERS.filter((p) => enabled.includes(p.id));
  if (providers.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-muted" aria-hidden>
        <span className="h-px flex-1 bg-line" />o<span className="h-px flex-1 bg-line" />
      </div>
      {providers.map((p) => (
        <Button
          key={p.id}
          type="button"
          variant="secondary"
          loading={pending === p.id}
          disabled={pending !== null}
          onClick={() => signIn(p.id)}
        >
          {pending === p.id ? null : p.icon}
          {p.label}
        </Button>
      ))}
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path fill="#F25022" d="M2 2h9.5v9.5H2z" />
      <path fill="#7FBA00" d="M12.5 2H22v9.5h-9.5z" />
      <path fill="#00A4EF" d="M2 12.5h9.5V22H2z" />
      <path fill="#FFB900" d="M12.5 12.5H22V22h-9.5z" />
    </svg>
  );
}
