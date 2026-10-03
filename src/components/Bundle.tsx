import { COVERS, coverFor, type CoverId } from "@/lib/covers";
import { hkd, pct } from "@/lib/format";
import type { Allocation } from "@/lib/optimiser";
import type { Season } from "@/lib/profile";
import { AiLine, Pill } from "./ui";

const entries = (a: Allocation) => (Object.entries(a) as [CoverId, number][]).filter(([, v]) => v > 0);

export function Donut({ allocation, size = 120, label, sub }: { allocation: Allocation; size?: number; label: string; sub?: string }) {
  const total = entries(allocation).reduce((s, [, v]) => s + v, 0);
  const r = 15.9155; // circumference = 100
  const segments = entries(allocation).map(([id, v], i, all) => ({
    id,
    share: (v / total) * 100,
    start: all.slice(0, i).reduce((s, [, x]) => s + (x / total) * 100, 0),
  }));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 42 42" className="size-full">
        <circle cx="21" cy="21" r={r} fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="5" />
        {segments.map(({ id, share, start }) => (
          <circle
            key={id}
            cx="21"
            cy="21"
            r={r}
            fill="none"
            stroke={COVERS[id].color}
            strokeWidth="5"
            strokeDasharray={`${Math.max(share - 1, 0)} ${100 - share + 1}`}
            strokeDashoffset={25 - start}
            className="transition-all duration-500"
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg leading-none font-bold">{label}</span>
        {sub && <span className="mt-1 text-[10px] opacity-70">{sub}</span>}
      </div>
    </div>
  );
}

export function Legend({ allocation }: { allocation: Allocation }) {
  const total = entries(allocation).reduce((s, [, v]) => s + v, 0);
  return (
    <ul className="space-y-1.5 text-sm">
      {entries(allocation).map(([id, v]) => (
        <li key={id} className="flex items-center gap-2">
          <span className="size-2.5 rounded-full" style={{ background: COVERS[id].color }} />
          <span className="flex-1">{COVERS[id].short}</span>
          <span className="font-medium tabular-nums">{hkd(v)}</span>
          <span className="w-8 text-right text-xs tabular-nums opacity-60">{pct(v, total)}%</span>
        </li>
      ))}
    </ul>
  );
}

export function CoverRows({ allocation, reasons, season, bonus = {} }: { allocation: Allocation; reasons: Record<string, string>; season: Season; bonus?: Allocation }) {
  return (
    <ul className="divide-y divide-line">
      {entries(allocation).map(([id, v]) => {
        const c = COVERS[id];
        return (
          <li key={id} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-start gap-3">
              <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{c.name}</span>
                  <Pill tone={c.kind === "parametric" ? "teal" : "neutral"}>{c.kind === "parametric" ? "Auto payout" : "Claim"}</Pill>
                </div>
                <p className="text-xs text-muted">{c.protects}</p>
                <p className="text-xs text-subtle">
                  {hkd(coverFor(id, v + (bonus[id] ?? 0), season))} {c.unit}
                  {bonus[id] ? <span className="text-good"> · incl. prevention reward</span> : null}
                </p>
              </div>
              <span className="text-sm font-medium tabular-nums">{hkd(v)}</span>
            </div>
            {reasons[id] && <AiLine className="mt-1.5 pl-5.5">{reasons[id]}</AiLine>}
          </li>
        );
      })}
    </ul>
  );
}
