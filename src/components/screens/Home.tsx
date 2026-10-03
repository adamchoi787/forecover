"use client";

import { ArrowRight, CalendarCheck, CalendarClock, CloudLightning, CloudSun, FileText, Gift, ShieldCheck, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { COVERS, coverFor, type CoverId } from "@/lib/covers";
import { cx, hkd, hktTime } from "@/lib/format";
import { useRebalance, useWeather } from "@/lib/hooks";
import { PLANS, priceOf } from "@/lib/plans";
import { earnedIn, MONTHLY_POINTS_CAP } from "@/lib/rewards";
import { contextOf, nextContextOf, pendingBonus, personaOf, pointsOf, scoreOfState, useStore } from "@/lib/store";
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
              {hkd(priceOf(s.plan))}
              <span className="text-sm font-normal text-lilac"> /month · {PLANS[s.plan].name}</span>
            </p>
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

      <ComingUp />
      <WeatherCard />
      <RebalanceCard />
      <ScoreCard />

      <Card>
        <h3 className="mb-3 text-xs font-medium tracking-wider text-subtle uppercase">What you care about, protected</h3>
        <CoverRows allocation={s.current} reasons={s.reasons} season={ctx.season} bonus={s.bonus} />
      </Card>

      {summary && <CoverSummary onClose={() => setSummary(false)} />}
    </div>
  );
}

/** Known plans over the next 3 months and what Forecover lines up for each. */
function ComingUp() {
  const persona = useStore(personaOf);
  return (
    <Card>
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wider text-subtle uppercase">
        <CalendarClock className="size-3.5" /> Coming up · next 3 months
      </h3>
      <ul className="space-y-3">
        {persona.upcoming.map((u) => (
          <li key={u.what} className="flex gap-3">
            <span className="w-16 shrink-0 text-xs font-medium text-teal-dark">{u.when}</span>
            <div className="min-w-0 flex-1 text-xs">
              <p className="text-sm font-medium">{u.what}</p>
              <p className="text-muted">
                <span className="font-medium text-navy">Protect:</span> {u.protect}
              </p>
              <p className="text-muted">
                <span className="font-medium text-navy">Prevent:</span> {u.prevent}
              </p>
              <p className="text-muted">
                <span className="font-medium text-navy">Reward:</span> {u.reward}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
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
  const points = pointsOf(s);
  const thisMonth = earnedIn(s.verified, s.cycle);
  const bonusCovers = Object.keys(pendingBonus(s)) as CoverId[];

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
            <span className="font-medium text-navy">{points} points</span> to spend · {thisMonth}/{MONTHLY_POINTS_CAP} banked this month
          </p>
          {bonusCovers.length > 0 && (
            <p className="text-xs text-good">Extra {bonusCovers.map((id) => COVERS[id].short.toLowerCase()).join(" and ")} cover from prevention next month</p>
          )}
        </div>
      </div>
      <Button variant="secondary" className="mt-3 w-full text-xs" onClick={() => s.setScreen("prevent")}>
        <Gift className="size-4 text-teal-dark" /> Earn & redeem rewards
      </Button>
    </Card>
  );
}

function CoverSummary({ onClose }: { onClose: () => void }) {
  const current = useStore((s) => s.current);
  const bonus = useStore((s) => s.bonus);
  const season = useStore((s) => contextOf(s).season);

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
                {COVERS[id].name}: {hkd(coverFor(id, v + (bonus[id] ?? 0), season))} {COVERS[id].unit}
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
          <p>• Verified prevention earns a reward you choose: extra cover, a partner perk or points.</p>
          <p>• Underwritten by a licensed insurer partner. Cancel any time.</p>
        </div>
      </div>
    </div>
  );
}
