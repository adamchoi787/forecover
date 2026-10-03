import { NextResponse } from "next/server";
import { fallbacks, normalise, outputs, type AiResult, type Inputs, type Output, type Task } from "@/lib/ai";
import { kimiJSON } from "@/lib/kimi";
import { prompts } from "@/lib/prompts";

const MAX_IMAGE_CHARS = 3_000_000;

const isTask = (t: unknown): t is Task => typeof t === "string" && t in prompts;

const hasValidImage = (input: object) =>
  !("image" in input) ||
  (typeof input.image === "string" && input.image.startsWith("data:image/") && input.image.length < MAX_IMAGE_CHARS);

export async function POST(req: Request) {
  const { task, input } = (await req.json().catch(() => ({}))) as { task?: unknown; input?: Inputs[Task] };
  if (!isTask(task) || !input || typeof input !== "object" || !hasValidImage(input)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const run = async <T extends Task>(t: T, i: Inputs[T]): Promise<AiResult<T>> => {
    try {
      const data = (await kimiJSON(outputs[t], prompts[t](i))) as Output<T>;
      return { data: normalise(t, i, data), source: "live" };
    } catch (err) {
      console.warn(`[ai:${t}] falling back to saved reply:`, (err as Error).message);
      return { data: fallbacks[t](i), source: "saved" };
    }
  };

  return NextResponse.json(await run(task, input as never));
}

/** Warm-up ping so the first live request on stage skips the cold start. */
export function GET() {
  return NextResponse.json({ ok: true });
}
