"use client";

import { Sparkles } from "lucide-react";
import { useRebalance } from "@/lib/hooks";
import { suggest } from "@/lib/optimiser";
import { contextOf, nextContextOf, useStore } from "@/lib/store";
import { BundleEditor } from "../BundleEditor";
import { CoverRows } from "../Bundle";
import { Card, SourceBadge } from "../ui";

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

  return (
    <BundleEditor
      initialPlan={s.next?.plan ?? s.plan}
      initialAllocation={s.next?.allocation ?? s.current}
      suggestFor={(plan) => suggest(s.profile, next, plan).allocation}
      reasons={s.rebalance?.reasons}
      previous={s.current}
      season={next.season}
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
