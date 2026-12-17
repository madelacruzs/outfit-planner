import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  // Google/Microsoft send `error` back when the user cancels or the provider rejects the sign-in.
  const reason = searchParams.has("error") ? "oauth" : "link";
  return NextResponse.redirect(new URL(`/login?error=${reason}`, origin));
}
