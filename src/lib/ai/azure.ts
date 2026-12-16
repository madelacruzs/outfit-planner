// Server-only: reads secret env vars. Never import this from a client component.
const ENDPOINT = (process.env.AZURE_OPENAI_ENDPOINT ?? "").replace(/\/+$/, "");
const KEY = process.env.AZURE_OPENAI_KEY ?? "";
const DEPLOYMENT = process.env.AZURE_DEPLOYMENT ?? "";
const API_VERSION = process.env.AZURE_API_VERSION ?? "2024-10-21";

export const isAiConfigured = Boolean(ENDPOINT && KEY && DEPLOYMENT);

export type ChatContent =
  | string
  | ({ type: "text"; text: string } | { type: "image_url"; image_url: { url: string; detail?: "low" | "high" } })[];

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: ChatContent;
}

export class AiError extends Error {
  constructor(
    message: string,
    readonly status = 502,
  ) {
    super(message);
  }
}

/** Calls the Azure OpenAI chat completions API and returns the parsed JSON reply. */
export async function chatJson(messages: ChatMessage[], { maxTokens = 400 } = {}): Promise<unknown> {
  if (!isAiConfigured) throw new AiError("La AI no está configurada.", 503);

  const url = `${ENDPOINT}/openai/deployments/${DEPLOYMENT}/chat/completions?api-version=${API_VERSION}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      messages,
      max_tokens: maxTokens,
      temperature: 0.2,
      response_format: { type: "json_object" },
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (res.status === 429) throw new AiError("La AI está ocupada. Inténtalo en un momento.", 429);
  if (!res.ok) throw new AiError(`Error de Azure AI (${res.status}).`);

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new AiError("La AI no devolvió respuesta.");
  try {
    return JSON.parse(content);
  } catch {
    throw new AiError("La AI devolvió una respuesta no válida.");
  }
}
