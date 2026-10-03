"use client";

import { Check, Minus, Plus, Sparkles, Wand2 } from "lucide-react";
import { useState } from "react";
import { COVERS, coverFor, type CoverId } from "@/lib/covers";
import { cx, hkd, pct } from "@/lib/format";
import { useRebalance } from "@/lib/hooks";
import { STEP_HKD, coversIn, minHKD, suggest, totalOf, type Allocation } from "@/lib/optimiser";
import type { Season } from "@/lib/profile";
import { contextOf, nextContextOf, useStore } from "@/lib/store";
import { CoverRows } from "../Bundle";
import { Button, Card, Pill, SourceBadge } from "../ui";

const BUDGET_MIN = 40;
const BUDGET_MAX = 200;

export function Plan() {
  const s = useStore();
  const next = nextContextOf(s);

  if (!next) {
    return (
      <div className="space-y-3 bg-mist p-4">
        <Card>
          <p className="font-medium">Your {contextOf(s).month} plan is active</p>
          <p className="mt-1 text-sm text-muted">Forecover will suggest June&apos;s split before the cycle ends. Nothing changes without your tap.</p>
        </Card>
        <Card>
          <CoverRows allocation={s.current} reasons={s.reasons} season={contextOf(s).season} />
        </Card>
      </div>
    );
  }

  return <AllocationEditor month={next.month} />;
}

function AllocationEditor({ month }: { month: string }) {
  const s = useStore();
  const rebalance = useRebalance();
  const nextCtx = nextContextOf(s)!;

  const [budget, setBudget] = useState(s.next?.budget ?? s.budget);
  const ai = suggest(s.profile, nextCtx, budget).allocation;
  const [draft, setDraft] = useState<Allocation>(() => s.next?.allocation ?? s.current);

  const covers = coversIn(ai, draft);
  const total = totalOf(draft);
  const left = budget - total;
  const matchesAi = covers.every((c) => (draft[c] ?? 0) === (ai[c] ?? 0));

  // Steps of HK$5, jumping between zero and the cover's minimum premium.
  const step = (id: CoverId, dir: 1 | -1) =>
    setDraft((d) => {
      const cur = d[id] ?? 0;
      const next = dir > 0 ? Math.max(cur + STEP_HKD, minHKD(id)) : cur - STEP_HKD < minHKD(id) ? 0 : cur - STEP_HKD;
      return { ...d, [id]: Math.min(budget, next) };
    });

  const confirm = () => s.confirmNext(budget, Object.fromEntries(Object.entries(draft).filter(([, v]) => v! > 0)));

  return (
    <div className="flex min-h-full flex-col bg-mist">
      <div className="flex-1 space-y-3 p-4">
        <div>
          <h2 className="text-lg font-bold">Your {month} plan</h2>
          <p className="text-sm text-muted">AI suggests, you decide. Changes start 1 {month}.</p>
        </div>

        <Card className="border-teal/40 bg-ice/60">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-dark">
              <Sparkles className="size-3.5" /> Why change?
            </span>
            <SourceBadge source={rebalance?.source ?? null} />
          </div>
          {rebalance ? (
            <p className="mt-1.5 text-sm text-muted">
              <span className="font-medium text-navy">{rebalance.headline}. </span>
              {rebalance.rationale}
            </p>
          ) : (
            <div className="mt-2 h-8 animate-pulse rounded bg-white" />
          )}
        </Card>

        <Card>
          <div className="flex items-baseline justify-between">
            <label htmlFor="budget" className="text-sm font-medium">
              Monthly budget
            </label>
            <span className="text-lg font-bold tabular-nums">{hkd(budget)}</span>
          </div>
          <input
            id="budget"
            type="range"
            min={BUDGET_MIN}
            max={BUDGET_MAX}
            step={10}
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
            className="mt-2 w-full accent-teal"
          />
          <div className="flex justify-between text-[10px] text-subtle">
            <span>{hkd(BUDGET_MIN)}</span>
            <span>{hkd(BUDGET_MAX)}</span>
          </div>
        </Card>

        <div className="space-y-2">
          {covers.map((id) => (
            <CoverRow
              key={id}
              id={id}
              value={draft[id] ?? 0}
              was={s.current[id] ?? 0}
              suggested={ai[id] ?? 0}
              budget={budget}
              season={nextCtx.season}
              reason={rebalance?.reasons[id]}
              canAdd={(draft[id] ?? 0) < budget}
              onStep={(dir) => step(id, dir)}
            />
          ))}
        </div>
      </div>

      <div className="sticky bottom-0 space-y-2 border-t border-line bg-white/95 p-3 backdrop-blur">
        <div className="flex items-center justify-between text-sm">
          <span
            className={cx(
              "rounded-full px-2.5 py-1 text-xs font-medium",
              left === 0 ? "bg-good/10 text-good" : left > 0 ? "bg-sun/25 text-navy" : "bg-alert/10 text-alert",
            )}
          >
            {left === 0 ? "Budget fully placed" : left > 0 ? `${hkd(left)} left to place` : `${hkd(-left)} over budget`}
          </span>
          <button onClick={() => setDraft(ai)} disabled={matchesAi} className="inline-flex items-center gap-1 text-xs font-medium text-teal-dark disabled:text-subtle">
            {matchesAi ? <Check className="size-3.5" /> : <Wand2 className="size-3.5" />}
            {matchesAi ? "Matches AI suggestion" : "Use AI suggestion"}
          </button>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={s.keepCurrent}>
            Keep current
          </Button>
          <Button className="flex-[1.4]" disabled={left !== 0} onClick={confirm}>
            Confirm {month} plan
          </Button>
        </div>
      </div>
    </div>
  );
}

interface RowProps {
  id: CoverId;
  value: number;
  was: number;
  suggested: number;
  budget: number;
  season: Season;
  reason?: string;
  canAdd: boolean;
  onStep: (dir: 1 | -1) => void;
}

function CoverRow({ id, value, was, suggested, budget, season, reason, canAdd, onStep }: RowProps) {
  const c = COVERS[id];
  const scale = (v: number) => `${Math.min(100, (v / budget) * 100)}%`;

  return (
    <Card className="p-3.5">
      <div className="flex items-center gap-3">
        <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{c.name}</p>
          <p className="text-xs text-subtle">
            {value ? `${hkd(coverFor(id, value, season))} ${c.unit}` : "Not covered"}
            {was !== value && ` · was ${hkd(was)}`}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <StepButton label={`Less ${c.name}`} disabled={value <= 0} onClick={() => onStep(-1)}>
            <Minus className="size-3.5" />
          </StepButton>
          <div className="w-14 text-center leading-tight">
            <p className="text-sm font-bold tabular-nums">{hkd(value)}</p>
            <p className="text-[10px] text-subtle tabular-nums">{pct(value, budget)}%</p>
          </div>
          <StepButton label={`More ${c.name}`} disabled={!canAdd} onClick={() => onStep(1)}>
            <Plus className="size-3.5" />
          </StepButton>
        </div>
      </div>

      <div className="relative mt-3 h-2 rounded-full bg-mist">
        <div className="h-full rounded-full transition-all duration-300" style={{ width: scale(value), background: c.color }} />
        {suggested > 0 && (
          <div className="absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded bg-teal-dark transition-all duration-300" style={{ left: scale(suggested) }} title={`AI suggests ${hkd(suggested)}`} />
        )}
      </div>

      <p className="mt-2 flex gap-1.5 text-xs leading-snug text-muted">
        <Sparkles className="mt-0.5 size-3 shrink-0 text-teal" />
        <span>
          <span className="font-medium text-teal-dark">
            {suggested ? `AI suggests ${hkd(suggested)}` : "AI suggests dropping this"}
            {value === suggested && " ✓"}
          </span>
          {reason && <> · {reason}</>}
        </span>
      </p>
      {c.id === "weatherIncome" && value > was && <Pill className="mt-2">Locked once Signal 1+ is issued</Pill>}
    </Card>
  );
}

function StepButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-8 place-items-center rounded-full border border-line bg-white text-navy transition hover:border-teal active:scale-95 disabled:opacity-30"
    >
      {children}
    </button>
  );
}
