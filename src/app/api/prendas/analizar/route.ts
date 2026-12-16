import { NextResponse } from "next/server";
import { AiError, chatJson, isAiConfigured } from "@/lib/ai/azure";
import { allowRequest } from "@/lib/ai/rate-limit";
import { parseItemSuggestion, TAGGING_PROMPT } from "@/lib/ai/tagging";
import { createClient } from "@/lib/supabase/server";

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/webp", "image/png", "image/jpeg"]);
const HOURLY_LIMIT = 60;

export async function POST(request: Request) {
  if (!isAiConfigured) return NextResponse.json({ error: "La AI no está configurada." }, { status: 503 });

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return NextResponse.json({ error: "Inicia sesión." }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const image = form?.get("image");
  if (!(image instanceof Blob) || !ALLOWED_TYPES.has(image.type) || image.size > MAX_BYTES) {
    return NextResponse.json({ error: "Imagen no válida." }, { status: 400 });
  }

  if (!allowRequest(`tag:${userId}`, HOURLY_LIMIT, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Has analizado muchas fotos. Inténtalo en una hora." }, { status: 429 });
  }

  const dataUrl = `data:${image.type};base64,${Buffer.from(await image.arrayBuffer()).toString("base64")}`;
  try {
    const raw = await chatJson([
      { role: "system", content: TAGGING_PROMPT },
      { role: "user", content: [{ type: "image_url", image_url: { url: dataUrl, detail: "low" } }] },
    ]);
    return NextResponse.json({ suggestion: parseItemSuggestion(raw) });
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "No se pudo analizar la foto." }, { status: 502 });
  }
}
