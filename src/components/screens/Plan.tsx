"use client";

import { Sparkles } from "lucide-react";
import { useRebalance } from "@/lib/hooks";
import { suggest } from "@/lib/optimiser";
import { nextContextOf, useStore } from "@/lib/store";
import { BundleEditor } from "../BundleEditor";
import { Card, SourceBadge } from "../ui";

export function Plan() {
  const s = useStore();
  const next = nextContextOf(s);

  return (
    <BundleEditor
      key={s.cycle}
      initialPlan={s.next?.plan ?? s.plan}
      initialAllocation={s.next?.allocation ?? s.current}
      suggestFor={(plan) => suggest(s.profile, next, plan).allocation}
      reasons={s.rebalance?.cycle === s.cycle ? s.rebalance.reasons : undefined}
      previous={s.current}
      context={next}
      confirmLabel={`Confirm ${next.month} plan`}
      onConfirm={s.confirmNext}
      secondary={{ label: "Keep current", onClick: s.keepCurrent }}
    >
      <div>
        <h2 className="text-lg font-bold">Your {next.month} plan</h2>
        <p className="text-sm text-muted">AI suggests, you decide. Changes start 1 {next.month}.</p>
      </div>
      <WhyChange />
    </BundleEditor>
  );
}

function WhyChange() {
  const rebalance = useRebalance();
  return (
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
  );
}
