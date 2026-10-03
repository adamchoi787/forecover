"use client";

import { Sparkles } from "lucide-react";
import { cx, hkd } from "@/lib/format";
import { PLAN_IDS, PLANS, type PlanId } from "@/lib/plans";

interface Props {
  selected?: PlanId;
  recommended?: PlanId;
  onSelect: (id: PlanId) => void;
  /** One-line chips for tight spaces, e.g. the plan editor. */
  compact?: boolean;
}

export function PlanPicker({ selected, recommended, onSelect, compact = false }: Props) {
  if (compact) {
    return (
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-mist p-1">
        {PLAN_IDS.map((id) => (
          <button
            key={id}
            onClick={() => onSelect(id)}
            className={cx("rounded-lg py-1.5 text-center leading-tight transition", selected === id ? "bg-navy text-white" : "text-muted hover:bg-white")}
          >
            <span className="block text-[11px]">{PLANS[id].name}</span>
            <span className="block text-sm font-bold tabular-nums">{hkd(PLANS[id].monthlyHKD)}</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      {PLAN_IDS.map((id) => {
        const p = PLANS[id];
        const active = selected === id;
        return (
          <button
            key={id}
            onClick={() => onSelect(id)}
            className={cx(
              "relative rounded-xl border p-3 text-left transition",
              active ? "border-navy bg-navy text-white" : recommended === id ? "border-teal bg-ice/60" : "border-line bg-white hover:border-teal",
            )}
          >
            {recommended === id && (
              <span className={cx("mb-1 inline-flex items-center gap-1 text-[10px] font-medium", active ? "text-teal" : "text-teal-dark")}>
                <Sparkles className="size-3" /> Recommended
              </span>
            )}
            <p className="text-sm font-medium">{p.name}</p>
            <p className="text-lg leading-tight font-bold tabular-nums">
              {hkd(p.monthlyHKD)}
              <span className={cx("text-xs font-normal", active ? "text-lilac" : "text-subtle")}>/mo</span>
            </p>
            {p.weeklyHKD && <p className={cx("text-[11px]", active ? "text-lilac" : "text-subtle")}>or {hkd(p.weeklyHKD)}/week</p>}
            <p className={cx("mt-1.5 text-[11px] leading-snug", active ? "text-lilac" : "text-muted")}>
              {p.covers} covers · {p.audience}
              {p.perk && ` · ${p.perk}`}
            </p>
          </button>
        );
      })}
    </div>
  );
}
