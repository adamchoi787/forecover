"use client";

import { MessageSquarePlus } from "lucide-react";
import { useState } from "react";
import { askAI } from "@/lib/client";
import type { CoverId } from "@/lib/covers";
import { useStore } from "@/lib/store";
import { AiLine, Button, Typing } from "./ui";

/**
 * "Can't find what you care about?" The AI maps a need in the user's own words to the closest
 * cover, or records it as unmet demand that partners see on their dashboard.
 */
export function NeedBox({ onMatch, compact = false }: { onMatch: (cover: CoverId) => void; compact?: boolean }) {
  const forceSaved = useStore((s) => s.forceSaved);
  const recordNeed = useStore((s) => s.recordNeed);
  const [need, setNeed] = useState("");
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<string | null>(null);

  async function submit() {
    const text = need.trim();
    if (!text) return;
    setBusy(true);
    const { data } = await askAI("match", { text }, forceSaved);
    const cover = data.cover as CoverId | null;
    recordNeed({ text, cover, summary: data.summary });
    if (cover) onMatch(cover);
    setReply(data.summary);
    setNeed("");
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      {!compact && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-subtle">
          <MessageSquarePlus className="size-3.5" /> Can&apos;t find what you care about?
        </p>
      )}
      <div className="flex gap-2">
        <input
          value={need}
          onChange={(e) => setNeed(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="e.g. my dog's vet bills, my camera gear"
          className="min-w-0 flex-1 rounded-xl border border-line bg-mist px-3 py-2 text-sm focus:border-teal focus:outline-none"
        />
        <Button variant="secondary" className="px-3 text-xs" disabled={!need.trim() || busy} onClick={submit}>
          {busy ? <Typing /> : "Tell us"}
        </Button>
      </div>
      {reply && <AiLine>{reply}</AiLine>}
    </div>
  );
}
