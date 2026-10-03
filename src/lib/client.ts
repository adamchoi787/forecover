import { fallbacks, type AiResult, type Inputs, type Task } from "./ai";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Calls the live AI through the server route. Falls back to the saved reply when
 * demo mode forces it, the network drops, or the request is slow or fails.
 */
export async function askAI<T extends Task>(task: T, input: Inputs[T], forceSaved = false): Promise<AiResult<T>> {
  const saved = (): AiResult<T> => ({ data: fallbacks[task](input), source: "saved" });
  if (forceSaved) {
    await sleep(task === "verify" || task === "claim" ? 1400 : 700);
    return saved();
  }
  try {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task, input }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as AiResult<T>;
  } catch {
    return saved();
  }
}

export const warmUp = () => fetch("/api/ai").catch(() => undefined);

/** Downscales a photo in the browser so uploads stay small and fast (well under Vercel's body limit). */
export async function toDataUrl(file: File, maxSide = 768, quality = 0.8): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}
