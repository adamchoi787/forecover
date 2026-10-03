"use client";

import { ArrowRight, CalendarCheck, CloudLightning, CloudSun, FileText, ShieldCheck, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { COVERS, coverFor, type CoverId } from "@/lib/covers";
import { cx, hkd, hktTime } from "@/lib/format";
import { useRebalance, useWeather } from "@/lib/hooks";
import { rewardOf } from "@/lib/prevention";
import { contextOf, doneThisCycle, nextContextOf, personaOf, priceOf, scoreOfState, useStore } from "@/lib/store";
import { CoverRows, Donut, Legend } from "../Bundle";
import { Button, Card, Pill, SourceBadge } from "../ui";

export function Home() {
  const [summary, setSummary] = useState(false);
  const s = useStore();
  const ctx = contextOf(s);

  return (
    <div className="space-y-3 bg-mist p-4">
      <section className="rounded-3xl bg-navy p-5 text-white">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-lilac">{ctx.month} cover · {ctx.season === "typhoon" ? "Typhoon season" : "Dry season"}</p>
            <p className="mt-1 text-2xl font-bold">
              {hkd(priceOf(s))}
              <span className="text-sm font-normal text-lilac"> /month</span>
            </p>
            {s.applied.discount > 0 && <p className="text-xs text-sun">{hkd(s.applied.discount)} off from prevention rewards</p>}
          </div>
          <Pill tone="teal" className="bg-white/10 text-teal">
            <ShieldCheck className="size-3" /> Active
          </Pill>
        </div>
        <div className="mt-4 flex items-center gap-4">
          <Donut allocation={s.current} size={96} label={`${Object.keys(s.current).length}`} sub="covers" />
          <div className="flex-1 text-white">
            <Legend allocation={s.current} />
          </div>
        </div>
        <button onClick={() => setSummary(true)} className="mt-4 inline-flex items-center gap-1.5 text-xs text-teal hover:underline">
          <FileText className="size-3.5" /> Full cover summary
        </button>
      </section>

      <WeatherCard />
      <RebalanceCard />
      <ScoreCard />

      <Card>
        <h3 className="mb-3 text-xs font-medium tracking-wider text-subtle uppercase">What you&apos;re covered for</h3>
        <CoverRows allocation={s.current} reasons={s.reasons} bonus={s.applied.bonus} />
      </Card>

      {summary && <CoverSummary onClose={() => setSummary(false)} />}
    </div>
  );
}

function WeatherCard() {
  const { status, error } = useWeather();
  const persona = useStore(personaOf);
  const covered = useStore((s) => (s.current.weatherIncome ?? 0) > 0);
  const trigger = status?.trigger;
  const [start, end] = persona.workingHours;

  return (
    <Card className={cx("flex items-center gap-3", trigger && "border-alert/40 bg-alert/5")}>
      <span className={cx("grid size-10 shrink-0 place-items-center rounded-full", trigger ? "bg-alert text-white" : "bg-ice text-teal-dark")}>
        {trigger ? <CloudLightning className="size-5" /> : <CloudSun className="size-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">
          {trigger ? `${trigger.label} in force` : error ? "HKO feed unreachable" : status?.warnings.length ? status.warnings.map((w) => w.name).join(", ") : "No warnings in force"}
        </p>
        <p className="text-xs text-subtle">
          {status?.source === "simulated" ? "Simulated HKO feed" : "Hong Kong Observatory · live"}
          {status && ` · ${hktTime(status.checkedAt)}`}
          {covered && ` · pays ${String(start).padStart(2, "0")}:00–${end}:00`}
        </p>
      </div>
    </Card>
  );
}

function RebalanceCard() {
  const s = useStore();
  const rebalance = useRebalance();
  const next = nextContextOf(s);

  if (!next) {
    return (
      <Card className="flex items-center gap-3 text-sm">
        <CalendarCheck className="size-5 text-teal" />
        <span className="flex-1">Your {contextOf(s).month} plan is active. Next AI review before June.</span>
      </Card>
    );
  }

  if (s.next) {
    return (
      <Card className="flex items-center gap-3">
        <CalendarCheck className="size-5 shrink-0 text-good" />
        <div className="flex-1 text-sm">
          <p className="font-medium">{next.month} plan confirmed</p>
          <p className="text-xs text-subtle">Starts 1 {next.month}. Changes never apply mid-event.</p>
        </div>
        <Button variant="ghost" className="px-2 text-xs" onClick={() => s.setScreen("plan")}>
          Edit
        </Button>
      </Card>
    );
  }

  return (
    <Card className="animate-rise border-teal/50 bg-ice/60">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-dark">
          <Sparkles className="size-3.5" /> AI suggestion for {next.month}
        </span>
        <SourceBadge source={rebalance?.source ?? null} />
      </div>
      {rebalance ? (
        <>
          <p className="mt-2 font-medium">{rebalance.headline}</p>
          <p className="mt-1 text-sm text-muted">{rebalance.rationale}</p>
        </>
      ) : (
        <div className="mt-2 space-y-2">
          <div className="h-4 w-2/3 animate-pulse rounded bg-white" />
          <div className="h-3 w-full animate-pulse rounded bg-white" />
        </div>
      )}
      <Button className="mt-3 w-full" onClick={() => s.setScreen("plan")}>
        Review {next.month} split <ArrowRight className="size-4" />
      </Button>
    </Card>
  );
}

function ScoreCard() {
  const s = useStore();
  const score = scoreOfState(s);
  const reward = rewardOf(s.budget, doneThisCycle(s));
  const next = nextContextOf(s);

  return (
    <Card>
      <div className="flex items-center gap-4">
        <div className="relative size-16 shrink-0">
          <svg viewBox="0 0 36 36" className="size-full -rotate-90">
            <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#f0eef7" strokeWidth="3.5" />
            <circle
              cx="18"
              cy="18"
              r="15.9155"
              fill="none"
              stroke="#e3d900"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={`${score} 100`}
              className="transition-all duration-700"
            />
          </svg>
          <span className="absolute inset-0 grid place-items-center text-lg font-bold">{score}</span>
        </div>
        <div className="flex-1">
          <p className="font-medium">Protection Score</p>
          <p className="text-xs text-subtle">
            {reward > 0
              ? s.rewardMode === "price"
                ? `${next ? next.month : "Next month"}: ${hkd(s.budget - reward)} (−${hkd(reward)})`
                : `${next ? next.month : "Next month"}: +${hkd(reward)} of extra cover`
              : "Complete prevention tasks to pay less."}
          </p>
        </div>
        <Button variant="secondary" className="px-3 text-xs" onClick={() => s.setScreen("prevent")}>
          Tasks
        </Button>
      </div>
      <div className="mt-3 grid grid-cols-2 rounded-full bg-mist p-1 text-xs">
        {(["price", "cover"] as const).map((m) => (
          <button
            key={m}
            onClick={() => s.setRewardMode(m)}
            className={cx("rounded-full py-1.5 transition", s.rewardMode === m ? "bg-white font-medium shadow-sm" : "text-subtle")}
          >
            {m === "price" ? "Lower my price" : "Add more cover"}
          </button>
        ))}
      </div>
    </Card>
  );
}

function CoverSummary({ onClose }: { onClose: () => void }) {
  const current = useStore((s) => s.current);
  const bonus = useStore((s) => s.applied.bonus);

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end bg-navy/40" onClick={onClose}>
      <div className="animate-rise max-h-[85%] overflow-y-auto rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold">Your cover in plain words</h3>
          <button onClick={onClose} aria-label="Close" className="text-subtle">
            <X className="size-5" />
          </button>
        </div>
        <ul className="space-y-3 text-sm">
          {(Object.entries(current) as [CoverId, number][]).map(([id, v]) => (
            <li key={id}>
              <p className="font-medium">
                {COVERS[id].name}: {hkd(coverFor(id, v + (bonus[id] ?? 0)))} {COVERS[id].unit}
              </p>
              <p className="text-muted">{COVERS[id].trigger}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1.5 rounded-xl bg-mist p-3 text-xs text-muted">
          <p>• AI recommends; nothing changes until you confirm.</p>
          <p>• Changes start next cycle, never during an event.</p>
          <p>• Weather cover can&apos;t be added once Signal 1 or above is in force.</p>
          <p>• AI never declines a claim. A person reviews anything not approved.</p>
          <p>• Underwritten by a licensed insurer partner. Cancel any time.</p>
        </div>
      </div>
    </div>
  );
}
