import type { z } from "zod";

/** Minimal client for the Kimi (Moonshot) OpenAI-compatible chat API. Server-side only. */

type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
export type Message = { role: "system" | "user"; content: string | Part[] };

const BASE_URL = process.env.KIMI_BASE_URL ?? "https://api.moonshot.ai/v1";
const MODEL = process.env.KIMI_MODEL ?? "kimi-k2.6";

export async function kimiJSON<S extends z.ZodType>(schema: S, messages: Message[], timeoutMs = 12000): Promise<z.infer<S>> {
  const key = process.env.KIMI_API_KEY;
  if (!key) throw new Error("KIMI_API_KEY is not set");

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      messages,
      thinking: { type: "disabled" },
      response_format: { type: "json_object" },
      max_tokens: 600,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`Kimi ${res.status}: ${(await res.text()).slice(0, 200)}`);

  const body = await res.json();
  const content: string = body.choices?.[0]?.message?.content ?? "";
  return schema.parse(JSON.parse(content));
}
