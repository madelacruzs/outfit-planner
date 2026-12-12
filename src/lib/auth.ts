/** Only allow same-site relative redirects. */
export function safeNext(value: string | string[] | null | undefined, fallback = "/"): string {
  const next = Array.isArray(value) ? value[0] : value;
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

const AUTH_ERRORS: Record<string, string> = {
  "Invalid login credentials": "El correo o la contraseña no son correctos.",
  "Email not confirmed": "Aún no has confirmado tu correo. Revisa tu bandeja de entrada.",
  "User already registered": "Ya existe una cuenta con ese correo. Prueba a iniciar sesión.",
  "Password should be at least 6 characters.": "La contraseña debe tener al menos 6 caracteres.",
};

export function translateAuthError(message: string): string {
  if (AUTH_ERRORS[message]) return AUTH_ERRORS[message];
  if (/rate limit/i.test(message)) return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
  if (/password/i.test(message) && /characters/i.test(message)) return "La contraseña es demasiado corta.";
  if (/same.*password/i.test(message)) return "La nueva contraseña debe ser distinta de la anterior.";
  return message;
}
