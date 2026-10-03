import { NextResponse } from "next/server";
import { HKO_WARNSUM_URL, toStatus, type WarnSum } from "@/lib/hko";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const res = await fetch(HKO_WARNSUM_URL, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`HKO ${res.status}`);
    return NextResponse.json(toStatus((await res.json()) as WarnSum, "live"));
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
