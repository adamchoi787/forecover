"use client";

import { Check, Minus, Plus, Sparkles, Wand2 } from "lucide-react";
import { useState } from "react";
import { COVERS, coverFor, type CoverId } from "@/lib/covers";
import { cx, hkd, pct } from "@/lib/format";
import { STEP_HKD, coversIn, minHKD, totalOf, type Allocation } from "@/lib/optimiser";
import { PLANS, priceOf, type PlanId } from "@/lib/plans";
import { coverLocks, type Context } from "@/lib/context";
import { cycloneSignalInForce } from "@/lib/hko";
import { useWeather } from "@/lib/hooks";
import type { Season } from "@/lib/profile";
import { NeedBox } from "./NeedBox";
import { PlanPicker } from "./PlanPicker";
import { Button, Card, Pill } from "./ui";

interface Props {
  initialPlan: PlanId;
  initialAllocation: Allocation;
  /** The AI's suggested split for a plan, marked on every row. */
  suggestFor: (plan: PlanId) => Allocation;
  reasons?: Record<string, string>;
  /** The split being replaced, shown as "was HK$x". Omit for a new subscription. */
  previous?: Allocation;
  /** The cycle this allocation applies to: sets seasonal prices and the anti-gaming locks. */
  context: Context;
  /** Heading and context cards above the plan picker. */
  children?: React.ReactNode;
  confirmLabel: string;
  onConfirm: (plan: PlanId, allocation: Allocation) => void;
  secondary?: { label: string; onClick: () => void };
}

const ALL_COVERS = Object.keys(COVERS) as CoverId[];

/**
 * The user's own allocation: pick a plan, step each cover in HK$5, add or remove covers.
 * The AI suggestion is marked on every row and can be applied in one tap; nothing moves on its own.
 */
export function BundleEditor({ initialPlan, initialAllocation, suggestFor, reasons = {}, previous, context, children, confirmLabel, onConfirm, secondary }: Props) {
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [draft, setDraft] = useState<Allocation>(initialAllocation);
  const [added, setAdded] = useState<CoverId[]>([]);
  const signal = cycloneSignalInForce(useWeather((w) => w.status));
  const locks = coverLocks(context, signal);
  const season = context.season;
  /** A locked cover can stay at what is already held but not go above it. */
  const ceiling = (id: CoverId) => (locks[id] ? (previous?.[id] ?? 0) : Infinity);

  const budget = priceOf(plan);
  const suggestion = suggestFor(plan);
  const ai = withinLocks(suggestion, ceiling);
  const rows = [...coversIn(ai, draft, previous ?? {}), ...added.filter((id) => !(id in ai) && !(id in draft))];
  const addable = ALL_COVERS.filter((id) => !rows.includes(id));

  const left = budget - totalOf(draft);
  const active = Object.values(draft).filter((v) => v! > 0).length;
  const tooMany = active > PLANS[plan].covers;
  const matchesAi = coversIn(ai, draft).every((c) => (draft[c] ?? 0) === (ai[c] ?? 0));

  // Steps of HK$5, jumping between zero and the cover's minimum premium.
  const step = (id: CoverId, dir: 1 | -1) =>
    setDraft((d) => {
      const cur = d[id] ?? 0;
      const next = dir > 0 ? Math.max(cur + STEP_HKD, minHKD(id)) : cur - STEP_HKD < minHKD(id) ? 0 : cur - STEP_HKD;
      return { ...d, [id]: Math.min(budget, ceiling(id), next) };
    });

  const addCover = (id: CoverId) => {
    setAdded((a) => [...new Set([...a, id])]);
    if (!draft[id]) step(id, 1);
  };

  const status = tooMany
    ? { tone: "bg-alert/10 text-alert", text: `${PLANS[plan].name} includes up to ${PLANS[plan].covers} covers` }
    : left === 0
      ? { tone: "bg-good/10 text-good", text: `All ${hkd(budget)} placed` }
      : left > 0
        ? { tone: "bg-sun/25 text-navy", text: `${hkd(left)} left to place` }
        : { tone: "bg-alert/10 text-alert", text: `${hkd(-left)} over plan price` };

  return (
    <div className="flex min-h-full flex-col bg-mist">
      <div className="flex-1 space-y-3 p-4">
        {children}

        <Card className="space-y-2">
          <div className="flex items-baseline justify-between">
            <p className="text-sm font-medium">Plan</p>
            <p className="text-xs text-subtle">
              Up to {PLANS[plan].covers} covers · {PLANS[plan].audience}
            </p>
          </div>
          <PlanPicker compact selected={plan} onSelect={setPlan} />
        </Card>

        <div className="space-y-2">
          {rows.map((id) => (
            <CoverRow
              key={id}
              id={id}
              value={draft[id] ?? 0}
              was={previous?.[id]}
              suggested={ai[id] ?? 0}
              budget={budget}
              season={season}
              reason={reasons[id]}
              canAdd={(draft[id] ?? 0) < Math.min(budget, ceiling(id))}
              lock={locks[id]}
              onStep={(dir) => step(id, dir)}
            />
          ))}
        </div>

        <Card className="space-y-3 p-3.5">
          {addable.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-subtle">Add a cover</p>
              <div className="flex flex-wrap gap-1.5">
                {addable.map((id) => (
                  <button
                    key={id}
                    disabled={!!locks[id]}
                    title={locks[id]}
                    onClick={() => addCover(id)}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-xs transition hover:border-teal disabled:opacity-40"
                  >
                    <Plus className="size-3" /> {COVERS[id].name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <NeedBox onMatch={(id) => !locks[id] && addCover(id)} />
        </Card>
      </div>

      <div className="sticky bottom-0 space-y-2 border-t border-line bg-white/95 p-3 backdrop-blur">
        <div className="flex items-center justify-between text-sm">
          <span className={cx("rounded-full px-2.5 py-1 text-xs font-medium", status.tone)}>{status.text}</span>
          <button
            onClick={() => setDraft(ai)}
            disabled={matchesAi}
            className="inline-flex items-center gap-1 text-xs font-medium text-teal-dark disabled:text-subtle"
          >
            {matchesAi ? <Check className="size-3.5" /> : <Wand2 className="size-3.5" />}
            {matchesAi ? "Matches AI suggestion" : "Use AI suggestion"}
          </button>
        </div>
        <div className="flex gap-2">
          {secondary && (
            <Button variant="secondary" className="flex-1" onClick={secondary.onClick}>
              {secondary.label}
            </Button>
          )}
          <Button
            className="flex-[1.4]"
            disabled={left !== 0 || tooMany}
            onClick={() => onConfirm(plan, Object.fromEntries(Object.entries(draft).filter(([, v]) => v! > 0)))}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Caps locked covers at their ceiling and spreads what's freed over the other suggested covers, in HK$5 steps. */
function withinLocks(suggestion: Allocation, ceiling: (id: CoverId) => number): Allocation {
  const capped = Object.fromEntries(
    (Object.entries(suggestion) as [CoverId, number][]).map(([id, v]) => [id, Math.min(v, ceiling(id))]).filter(([, v]) => (v as number) > 0),
  ) as Allocation;
  let freed = totalOf(suggestion) - totalOf(capped);
  const open = (Object.keys(capped) as CoverId[]).filter((id) => ceiling(id) === Infinity).sort((x, y) => capped[y]! - capped[x]!);
  for (let i = 0; freed > 0 && open.length; i = (i + 1) % open.length, freed -= STEP_HKD) capped[open[i]]! += STEP_HKD;
  return capped;
}

interface RowProps {
  id: CoverId;
  value: number;
  was?: number;
  suggested: number;
  budget: number;
  season: Season;
  reason?: string;
  canAdd: boolean;
  lock?: string;
  onStep: (dir: 1 | -1) => void;
}

function CoverRow({ id, value, was, suggested, budget, season, reason, canAdd, lock, onStep }: RowProps) {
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
            {was !== undefined && was !== value && ` · was ${hkd(was)}`}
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
          <div
            className="absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded bg-teal-dark transition-all duration-300"
            style={{ left: scale(suggested) }}
            title={`AI suggests ${hkd(suggested)}`}
          />
        )}
      </div>

      <p className="mt-2 flex gap-1.5 text-xs leading-snug text-muted">
        <Sparkles className="mt-0.5 size-3 shrink-0 text-teal" />
        <span>
          <span className="font-medium text-teal-dark">
            {suggested ? `AI suggests ${hkd(suggested)}` : "Not in the AI suggestion"}
            {suggested > 0 && value === suggested && " ✓"}
          </span>
          {reason ? <> · {reason}</> : !suggested && <> · {c.trigger.split(". ")[0].replace(/\.$/, "")}.</>}
        </span>
      </p>
      {lock && <Pill className="mt-2">{lock}</Pill>}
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
