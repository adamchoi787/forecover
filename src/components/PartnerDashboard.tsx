"use client";

import { ArrowLeft, CheckCircle2, Gift, MessageSquarePlus, CloudLightning, ShieldCheck, Smartphone, SlidersHorizontal, UserRound, XCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { COVERS, pricingCheck, type CoverId } from "@/lib/covers";
import { cx, hkd, hktTime, pct } from "@/lib/format";
import { useHydrated } from "@/lib/hooks";
import { suggest, type Allocation } from "@/lib/optimiser";
import { monthName } from "@/lib/calendar";
import { contextFor } from "@/lib/context";
import { PERSONAS } from "@/lib/personas";
import { PLAN_IDS, PLANS, priceOf } from "@/lib/plans";
import { useStore, type LogEvent } from "@/lib/store";
import { DataLoop, PartnerCapacity, PilotMetrics, RewardEngine, ValueFrameworks } from "./PartnerStrategy";
import { Card, Logo, Pill } from "./ui";

/* Illustrative figures for the pitch; all placeholders to validate with bolttech mentors. */
const KPIS = [
  { label: "Active subscribers", value: "12,480", note: "+9% month on month" },
  { label: "Average plan", value: "HK$82", note: "per subscriber / month" },
  { label: "Prevention completion", value: "64%", note: "tasks done per active cover" },
  { label: "Claims avoided", value: "HK$148k", note: "per month vs. control group" },
  { label: "Signal to payout", value: "4 s", note: "median, no claim form" },
  { label: "3-month retention", value: "81%", note: "pilot target 70%" },
];

/** Essential plan, HK$70/month. */
const ECONOMICS_PLAN = PLANS.essential;
const ECONOMICS = [
  { label: "Expected claims", hkd: 38, note: "≈55% loss ratio before prevention", color: "#534f85" },
  { label: "Partner commission", hkd: 10, note: "≈15% of premium", color: "#ff5a36" },
  { label: "Insurer margin & platform fee", hkd: 13, note: "shared under partnership", color: "#00bac7" },
  { label: "Prevention rewards", hkd: 5, note: "extra cover, partner perks and points; partly partner-funded", color: "#e3d900" },
  { label: "AI, cloud & operations", hkd: 4, note: "mostly automated", color: "#a29fb9" },
];

const PARITY = [
  { group: "Age 18–25", approval: 0.93 },
  { group: "Age 26–40", approval: 0.94 },
  { group: "Age 41+", approval: 0.92 },
  { group: "Female", approval: 0.94 },
  { group: "Male", approval: 0.93 },
];

export function PartnerDashboard() {
  const hydrated = useHydrated();
  useEffect(() => {
    const sync = () => useStore.persist.rehydrate();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  return (
    <div className="min-h-dvh bg-mist text-navy">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo className="text-xl" />
            <span className="text-sm text-lilac">Partner console</span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-lilac">DashGo × Forecover · underwritten by a licensed insurer partner</span>
            <Pill tone="sun">Illustrative data</Pill>
            <Link href="/" className="inline-flex items-center gap-1 text-teal hover:underline">
              <ArrowLeft className="size-3.5" /> Demo
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6">
        <p className="text-xs text-subtle">Figures are illustrative pilot hypotheses, not bolttech or insurer data. Validate in a pilot.</p>
        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {KPIS.map((k) => (
            <Card key={k.label}>
              <p className="text-xs text-subtle">{k.label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{k.value}</p>
              <p className="text-[11px] text-subtle">{k.note}</p>
            </Card>
          ))}
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <SeasonMix />
          <Economics />
          <PreventionTest />
          <ResponsibleAi hydrated={hydrated} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <RewardEngine />
          <PartnerCapacity />
          <ValueFrameworks />
          <DataLoop />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <PilotMetrics />
          <UnmetDemand hydrated={hydrated} />
        </div>

        <PlansCard />
        <PricingTable />

        {hydrated && <SessionFeed />}
      </main>
    </div>
  );
}

const MIX_ORDER: CoverId[] = ["weatherIncome", "device", "accident"];

function SeasonMix() {
  const peter = PERSONAS.peter;
  const price = priceOf(peter.profile.plan);
  const rows: { label: string; allocation: Allocation }[] = [
    { label: `Dry season (${monthName(0)})`, allocation: suggest(peter.profile, contextFor(0, peter.plans)).allocation },
    { label: `Typhoon season (${monthName(1)})`, allocation: suggest(peter.profile, contextFor(1, peter.plans)).allocation },
  ];

  return (
    <Card>
      <h2 className="font-bold">
        How AI re-aims a rider&apos;s {PLANS[peter.profile.plan].name} plan ({hkd(price)})
      </h2>
      <p className="text-sm text-subtle">Optimiser suggestion for the rider segment; riders confirm every change.</p>
      <div className="mt-4 space-y-4">
        {rows.map(({ label, allocation }) => (
          <div key={label}>
            <p className="mb-1.5 text-xs text-muted">{label}</p>
            <div className="flex h-8 gap-0.5 overflow-hidden rounded-lg">
              {MIX_ORDER.map((id) => [id, allocation[id] ?? 0] as const).map(([id, v]) => (
                <div key={id} className="flex items-center justify-center text-[11px] font-medium" style={{ width: `${pct(v, price)}%`, background: COVERS[id].color, color: id === "device" ? "white" : "#0a0842" }}>
                  {hkd(v)}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
        {MIX_ORDER.map((id) => (
          <span key={id} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: COVERS[id].color }} /> {COVERS[id].name}
          </span>
        ))}
      </div>
    </Card>
  );
}

function Economics() {
  return (
    <Card>
      <h2 className="font-bold">Monthly economics per subscriber</h2>
      <p className="text-sm text-subtle">
        On the {ECONOMICS_PLAN.name} plan ({hkd(ECONOMICS_PLAN.monthlyHKD)}/month). Illustrative hypothesis to validate with insurer data.
      </p>
      <div className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded-full">
        {ECONOMICS.map((e) => (
          <div key={e.label} style={{ width: `${pct(e.hkd, ECONOMICS_PLAN.monthlyHKD)}%`, background: e.color }} />
        ))}
      </div>
      <table className="mt-4 w-full text-sm">
        <tbody className="divide-y divide-line">
          {ECONOMICS.map((e) => (
            <tr key={e.label}>
              <td className="py-2">
                <span className="mr-2 inline-block size-2.5 rounded-full" style={{ background: e.color }} />
                {e.label}
                <span className="block pl-[18px] text-xs text-subtle">{e.note}</span>
              </td>
              <td className="py-2 text-right font-medium tabular-nums">{hkd(e.hkd)}</td>
            </tr>
          ))}
          <tr>
            <td className="py-2 font-bold">Premium</td>
            <td className="py-2 text-right font-bold tabular-nums">{hkd(ECONOMICS_PLAN.monthlyHKD)}</td>
          </tr>
        </tbody>
      </table>
    </Card>
  );
}

function PreventionTest() {
  const [reward, setReward] = useState(3);
  const [before, setBefore] = useState(4);
  const [after, setAfter] = useState(2.5);
  const [avgClaim, setAvgClaim] = useState(800);
  const saving = ((before - after) / 100) * avgClaim;
  const passes = reward < saving;

  const fields = [
    { label: "Reward cost per user (HK$)", value: reward, set: setReward, step: 0.5 },
    { label: "Monthly claim rate before (%)", value: before, set: setBefore, step: 0.1 },
    { label: "Monthly claim rate after (%)", value: after, set: setAfter, step: 0.1 },
    { label: "Average claim (HK$)", value: avgClaim, set: setAvgClaim, step: 50 },
  ];

  return (
    <Card>
      <h2 className="font-bold">The prevention test</h2>
      <p className="text-sm text-subtle">Reward cost &lt; claim probability reduction × average claim cost</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {fields.map((f) => (
          <label key={f.label} className="text-xs text-muted">
            {f.label}
            <input
              type="number"
              min={0}
              step={f.step}
              value={f.value}
              onChange={(e) => f.set(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-line bg-mist px-3 py-2 text-sm text-navy tabular-nums focus:border-teal focus:outline-none"
            />
          </label>
        ))}
      </div>
      <div className={cx("mt-4 flex items-center gap-3 rounded-xl p-3", passes ? "bg-good/10" : "bg-alert/10")}>
        {passes ? <CheckCircle2 className="size-6 text-good" /> : <XCircle className="size-6 text-alert" />}
        <div className="text-sm">
          <p className="font-bold">
            {hkd(reward)} reward vs {hkd(Math.round(saving * 100) / 100)} claims avoided
          </p>
          <p className="text-xs text-muted">
            {passes ? `Pays for itself: net ${hkd(Math.round((saving - reward) * 100) / 100)} per user per month.` : "Reward costs more than it saves. Lower it or drop the task."}
          </p>
        </div>
      </div>
    </Card>
  );
}

function ResponsibleAi({ hydrated }: { hydrated: boolean }) {
  const referred = useStore((s) => s.claims.filter((c) => c.decision === "refer_to_human").length);
  return (
    <Card>
      <h2 className="font-bold">Responsible AI and controls</h2>
      <ul className="mt-3 space-y-2 text-sm">
        <li className="flex gap-2">
          <ShieldCheck className="size-4 shrink-0 text-teal" /> Never used in pricing or advice: age, gender, ethnicity, religion, district.
        </li>
        <li className="flex gap-2">
          <ShieldCheck className="size-4 shrink-0 text-teal" /> The optimiser sets every number; AI only explains it, in one plain sentence.
        </li>
        <li className="flex gap-2">
          <ShieldCheck className="size-4 shrink-0 text-teal" /> AI can approve or refer a claim, never decline it. Declines by AI: <b>0</b>.
        </li>
      </ul>
      <p className="mt-4 text-xs font-medium tracking-wider text-subtle uppercase">Verification and fraud controls</p>
      <ul className="mt-2 grid gap-1 text-xs text-muted sm:grid-cols-2">
        <li>• AI checks photos, screenshots and device data</li>
        <li>• Anomaly scoring on claims and prevention</li>
        <li>• Random human audit of 1 in 20 automated decisions</li>
        <li>• Risk-based human review of unusual cases</li>
        <li>• Appeal to a person on any AI decision</li>
        <li>• Audits label data and track model quality over time</li>
      </ul>
      <p className="mt-4 text-xs font-medium tracking-wider text-subtle uppercase">Outcome parity audit (claim approval rate)</p>
      <div className="mt-2 space-y-1.5">
        {PARITY.map((p) => (
          <div key={p.group} className="flex items-center gap-3 text-xs">
            <span className="w-20 text-muted">{p.group}</span>
            <div className="h-2 flex-1 rounded-full bg-mist">
              <div className="h-full rounded-full bg-teal" style={{ width: `${p.approval * 100}%` }} />
            </div>
            <span className="w-9 text-right tabular-nums">{Math.round(p.approval * 100)}%</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-subtle">Groups are measured for auditing only and are never model inputs.</p>
      <p className="mt-3 rounded-lg bg-mist px-3 py-2 text-xs text-muted">
        Human review queue: <b className="text-navy">{3 + (hydrated ? referred : 0)}</b> claims
      </p>
    </Card>
  );
}

function PlansCard() {
  return (
    <Card>
      <h2 className="font-bold">Plans</h2>
      <p className="text-sm text-subtle">Fixed, insurer-approved prices by segment. AI recommends a plan and splits it across covers; it never prices individuals.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PLAN_IDS.map((id) => {
          const p = PLANS[id];
          return (
            <div key={id} className="rounded-xl bg-mist p-3">
              <p className="text-sm font-medium">{p.name}</p>
              <p className="text-xl font-bold tabular-nums">
                {hkd(p.monthlyHKD)}
                <span className="text-xs font-normal text-subtle">/month</span>
              </p>
              {p.weeklyHKD && <p className="text-xs text-subtle">or {hkd(p.weeklyHKD)}/week for weekly earners</p>}
              <p className="mt-1 text-xs text-muted">
                Up to {p.covers} covers · {p.audience}
                {p.perk && ` · ${p.perk}`}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function PricingTable() {
  const ids = Object.keys(COVERS) as CoverId[];
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-bold">Do the numbers work?</h2>
        <p className="text-xs text-subtle">Expected claims = claims per month × average paid. Target loss ratio 50–60%. Estimates to validate with the insurer.</p>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="text-left text-xs text-subtle">
            <tr className="border-b border-line">
              <th className="py-2 font-medium">Cover</th>
              <th className="py-2 text-right font-medium">Premium</th>
              <th className="py-2 font-medium pl-4">Buys</th>
              <th className="py-2 text-right font-medium">Claims / month</th>
              <th className="py-2 text-right font-medium">Avg paid</th>
              <th className="py-2 text-right font-medium">Expected claims</th>
              <th className="py-2 text-right font-medium">Loss ratio</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {ids.map((id) => {
              const c = COVERS[id];
              const p = pricingCheck(id);
              return (
                <tr key={id}>
                  <td className="py-2">
                    <span className="mr-2 inline-block size-2.5 rounded-full" style={{ background: c.color }} />
                    {c.name}
                    <span className="block pl-[18px] text-xs text-subtle">{c.pricing.note}</span>
                  </td>
                  <td className="py-2 text-right tabular-nums">{hkd(p.typicalHKD)}</td>
                  <td className="py-2 pl-4 text-muted">
                    {hkd(p.cover)} {c.unit}
                  </td>
                  <td className="py-2 text-right tabular-nums">{+(c.pricing.frequency * 100).toFixed(2)}%</td>
                  <td className="py-2 text-right tabular-nums">{hkd(p.avgPaid)}</td>
                  <td className="py-2 text-right tabular-nums">{hkd(Math.round(p.expectedHKD * 10) / 10)}</td>
                  <td className="py-2 text-right font-medium tabular-nums">{Math.round(p.lossRatio * 100)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** Needs users described that no cover matched: demand signals for new products and partners. */
function UnmetDemand({ hydrated }: { hydrated: boolean }) {
  const requests = useStore((s) => s.requests);
  const session = hydrated ? requests : [];
  return (
    <Card>
      <h2 className="flex items-center gap-2 font-bold">
        <MessageSquarePlus className="size-4 text-teal" /> What users asked for
      </h2>
      <p className="text-sm text-subtle">Needs typed into &ldquo;Can&apos;t find it? Tell us&rdquo;, matched by AI or logged as unmet demand.</p>
      {session.length ? (
        <ul className="mt-3 space-y-1.5 text-sm">
          {session.slice(0, 8).map((r) => (
            <li key={r.at} className="flex items-start gap-2">
              <span className="flex-1">&ldquo;{r.text}&rdquo;</span>
              {r.cover ? <Pill tone="teal">{COVERS[r.cover].short}</Pill> : <Pill tone="sun">Unmet</Pill>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted">Nothing yet in this session.</p>
      )}
      <p className="mt-3 text-xs font-medium tracking-wider text-subtle uppercase">Illustrative top unmet needs</p>
      <p className="mt-1 text-xs text-muted">Dental treatment · rental deposit disputes · gadgets stolen abroad · sports equipment · tutoring cancellations</p>
    </Card>
  );
}

const EVENT_ICONS: Record<LogEvent["kind"], typeof UserRound> = {
  onboard: UserRound,
  plan: SlidersHorizontal,
  prevention: ShieldCheck,
  payout: CloudLightning,
  claim: Smartphone,
  reward: Gift,
  demand: MessageSquarePlus,
};

function SessionFeed() {
  const events = useStore((s) => s.events);
  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="font-bold">Live from this demo session</h2>
        <Pill tone="teal">Updates as you use the app</Pill>
      </div>
      {events.length ? (
        <ul className="mt-3 divide-y divide-line text-sm">
          {events.slice(0, 12).map((e) => {
            const Icon = EVENT_ICONS[e.kind];
            return (
              <li key={`${e.at}-${e.text}`} className="flex items-center gap-3 py-2">
                <Icon className="size-4 text-teal" />
                <span className="flex-1">{e.text}</span>
                <span className="text-xs text-subtle tabular-nums">{hktTime(e.at)}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-subtle">No activity yet. Run the demo in another tab and events appear here.</p>
      )}
    </Card>
  );
}
