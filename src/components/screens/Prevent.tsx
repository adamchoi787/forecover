"use client";

import { Award, Check, Cpu, Gift, RotateCcw, ShieldCheck, ShieldPlus, Sparkles, Ticket, UserRound, Wallet } from "lucide-react";
import { useState } from "react";
import type { Source } from "@/lib/ai";
import { askAI } from "@/lib/client";
import { COVERS, coverFor } from "@/lib/covers";
import { cx, hkd } from "@/lib/format";
import { useGeneratedPrevention } from "@/lib/hooks";
import { tasksFor, type PreventionTask } from "@/lib/prevention";
import { labelFor, type Profile } from "@/lib/profile";
import { BONUS_COVER_HKD, earnedIn, LOYALTY, MONTHLY_POINTS_CAP, REWARDS, rewardById, type RewardChoice } from "@/lib/rewards";
import { contextOf, doneThisCycle, nextContextOf, pointsOf, scoreOfState, useStore } from "@/lib/store";
import { PhotoButton } from "../PhotoButton";
import { Button, Card, Pill, SourceBadge, Typing } from "../ui";

export function Prevent() {
  const s = useStore();
  const [tab, setTab] = useState<"earn" | "redeem">("earn");
  const earned = earnedIn(s.verified, s.cycle);

  return (
    <div className="space-y-3 bg-mist p-4">
      <section className="rounded-3xl bg-navy p-5 text-white">
        <p className="text-xs text-lilac">Prevent a loss, earn rewards</p>
        <div className="mt-2 flex items-end justify-between">
          <div>
            <p className="text-3xl font-bold tabular-nums">{pointsOf(s)}</p>
            <p className="text-xs text-lilac">Forecover Points</p>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-sun tabular-nums">{scoreOfState(s)}</p>
            <p className="text-xs text-lilac">Protection Score</p>
          </div>
        </div>
        <div className="mt-3">
          <div className="flex justify-between text-[11px] text-lilac">
            <span>Points banked this month</span>
            <span className="tabular-nums">
              {earned}/{MONTHLY_POINTS_CAP}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-sun transition-all duration-500" style={{ width: `${(earned / MONTHLY_POINTS_CAP) * 100}%` }} />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 rounded-full bg-white p-1 text-sm ring-1 ring-line">
        {(["earn", "redeem"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cx("rounded-full py-1.5 transition", tab === t ? "bg-navy font-medium text-white" : "text-subtle")}>
            {t === "earn" ? "Prevent & earn" : "Rewards"}
          </button>
        ))}
      </div>

      {tab === "earn" ? <Earn /> : <Rewards />}
    </div>
  );
}

function Earn() {
  const s = useStore();
  const generated = useGeneratedPrevention();
  const done = doneThisCycle(s);
  const examples = tasksFor(s.current);

  return (
    <>
      <p className="px-1 text-xs text-subtle">Each verified action earns a reward you choose. Only verified actions count.</p>

      <div className="flex items-center justify-between px-1 pt-1">
        <h3 className="text-xs font-medium tracking-wider text-subtle uppercase">For what&apos;s coming up</h3>
        <SourceBadge source={generated?.source ?? null} />
      </div>
      {generated
        ? generated.actions.map((t) => <TaskCard key={t.id} task={t} done={done.includes(t.id)} />)
        : [0, 1].map((i) => <Card key={i} className="h-24 animate-pulse" />)}

      <h3 className="px-1 pt-2 text-xs font-medium tracking-wider text-subtle uppercase">Examples for your covers</h3>
      {examples.map((t) => (
        <TaskCard key={t.id} task={t} done={done.includes(t.id)} />
      ))}
    </>
  );
}

function Rewards() {
  const s = useStore();
  const points = pointsOf(s);
  const months = s.cycle + 1;

  return (
    <>
      <h3 className="px-1 text-xs font-medium tracking-wider text-subtle uppercase">Redeem points</h3>
      {REWARDS.map((r) => (
        <Card key={r.id} className="flex items-center gap-3 p-3.5">
          <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl", r.kind === "cash" ? "bg-sun/30 text-navy" : "bg-ice text-teal-dark")}>
            {r.kind === "cash" ? <Wallet className="size-5" /> : r.kind === "perk" ? <Gift className="size-5" /> : <Ticket className="size-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{r.title}</p>
            <p className="text-xs text-subtle">
              {r.partner} · {r.detail}
            </p>
          </div>
          <Button variant={points >= r.points ? "primary" : "secondary"} disabled={points < r.points} onClick={() => s.redeem(r.id)} className="shrink-0 px-3 text-xs">
            {r.points} pts
          </Button>
        </Card>
      ))}

      <h3 className="px-1 pt-2 text-xs font-medium tracking-wider text-subtle uppercase">Loyalty</h3>
      <Card className="space-y-2.5 p-3.5 text-sm">
        <div className="flex items-center gap-3">
          <Award className="size-5 shrink-0 text-teal-dark" />
          <div className="flex-1">
            <p className="font-medium">No-claim month</p>
            <p className="text-xs text-subtle">+{LOYALTY.noClaimMonthPoints} points at the end of each month without a claim.</p>
          </div>
          {s.loyalty.length > 0 && <Pill tone="good">Earned ×{s.loyalty.length}</Pill>}
        </div>
        {LOYALTY.milestones.map((m) => (
          <div key={m.months} className="flex items-center gap-3">
            <Award className="size-5 shrink-0 text-lilac" />
            <div className="flex-1">
              <p className="font-medium">{m.title}</p>
              <p className="text-xs text-subtle">{m.reward}</p>
            </div>
            <span className="text-xs text-subtle tabular-nums">
              {Math.min(months, m.months)}/{m.months} months
            </span>
          </div>
        ))}
      </Card>

      {s.redemptions.length > 0 && (
        <>
          <h3 className="px-1 pt-2 text-xs font-medium tracking-wider text-subtle uppercase">My rewards</h3>
          {s.redemptions.map((x) => {
            const r = rewardById(x.rewardId);
            return (
              <Card key={x.id} className="animate-rise flex items-center gap-3 border-dashed p-3.5">
                <Gift className="size-5 shrink-0 text-teal-dark" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{r.title}</p>
                  <p className="text-xs text-subtle">
                    {r.kind === "cash" ? "Added to wallet" : `${r.partner} · valid 60 days`}
                    {x.via === "action" && " · earned by prevention"}
                  </p>
                </div>
                {r.kind !== "cash" && <code className="rounded-lg bg-mist px-2 py-1 text-xs font-bold tracking-wider">{x.code}</code>}
              </Card>
            );
          })}
        </>
      )}
    </>
  );
}

/** Rule-based reward pick, used offline and for device checks that don't go through the AI. */
function ruleReward(task: PreventionTask, profile: Profile): RewardChoice {
  if (["event", "travel", "flightDelay"].includes(task.cover)) return "perk";
  if (profile.job === "rider" || profile.job === "freelancer" || profile.job === "student") return "points";
  return "cover";
}

const describeUser = (p: Profile) => `${labelFor("job", p.job)}; gets around by ${labelFor("commute", p.commute)}; plans: ${labelFor("plans", p.plans)}`;

type Verdict = { pass: boolean; reason: string; source: Source } | null;

function TaskCard({ task, done }: { task: PreventionTask; done: boolean }) {
  const forceSaved = useStore((s) => s.forceSaved);
  const profile = useStore((s) => s.profile);
  const verifyTask = useStore((s) => s.verifyTask);
  const verified = useStore((s) => s.verified.findLast((v) => v.taskId === task.id && v.cycle === s.cycle));
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [check, setCheck] = useState<Verdict>(null);
  const [appealed, setAppealed] = useState(false);
  const perk = rewardById(task.perk);
  const rule = ruleReward(task, profile);

  async function checkPhoto(image: string) {
    setPhoto(image);
    setCheck(null);
    setAppealed(false);
    setBusy(true);
    const { data, source } = await askAI(
      "verify",
      { title: task.title, criteria: task.criteria ?? task.detail, screenshot: task.screenshot, image, user: describeUser(profile), perk: perk.title, ruleReward: rule },
      forceSaved,
    );
    setBusy(false);
    setCheck({ pass: data.pass, reason: data.reason, source });
    if (data.pass) verifyTask(task, { reason: data.reason, source, recommended: data.reward, rewardWhy: data.rewardWhy });
  }

  async function runDiagnostic() {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 1200));
    setBusy(false);
    verifyTask(task, { reason: task.reading ?? "Check complete.", source: "device", recommended: rule, rewardWhy: "" });
  }

  return (
    <Card className={cx("space-y-3", done && "border-good/40")}>
      <div className="flex items-start gap-3">
        <span className={cx("grid size-9 shrink-0 place-items-center rounded-full", done ? "bg-good text-white" : "bg-ice text-teal-dark")}>
          {done ? <Check className="size-4" /> : task.generated ? <Sparkles className="size-4" /> : task.verify === "photo" ? <ShieldCheck className="size-4" /> : <Cpu className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{task.title}</p>
          <p className="text-xs text-subtle">{task.detail}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <Pill>{COVERS[task.cover].name}</Pill>
            <Pill tone="sun">+{task.points} pts or a reward</Pill>
          </div>
        </div>
      </div>

      {photo && (
        // eslint-disable-next-line @next/next/no-img-element -- local data URL preview
        <img src={photo} alt="Your photo" className="h-36 w-full rounded-xl object-cover" />
      )}

      {busy && (
        <p className="flex items-center gap-2 text-xs text-subtle">
          <Typing /> {task.verify === "photo" ? "Checking with AI vision…" : "Reading from device…"}
        </p>
      )}

      {done && verified ? (
        <>
          <div className="animate-rise flex items-start gap-2 rounded-xl bg-good/10 p-2.5 text-xs text-good">
            <Check className="mt-0.5 size-3.5 shrink-0" />
            <div className="flex-1">
              <p className="font-medium">Verified · Protection Score +{task.points}</p>
              <p className="text-good/80">{verified.reason}</p>
              {verified.source === "device" && <p className="mt-1 text-subtle">Simulated here; the native app reads this directly from the phone.</p>}
            </div>
            {verified.source !== "device" && <SourceBadge source={verified.source} />}
          </div>
          <RewardPicker task={task} recommended={verified.recommended} why={verified.rewardWhy} chosen={verified.reward} />
        </>
      ) : check && !check.pass ? (
        <div className="space-y-1.5 rounded-xl bg-alert/10 p-2.5 text-xs text-alert">
          <div className="flex items-start gap-2">
            <RotateCcw className="mt-0.5 size-3.5 shrink-0" />
            <p className="flex-1">{check.reason}</p>
            <SourceBadge source={check.source} />
          </div>
          {appealed ? (
            <p className="flex items-center gap-1.5 text-subtle">
              <UserRound className="size-3.5" /> Sent to a person for review.
            </p>
          ) : (
            <button onClick={() => setAppealed(true)} className="text-subtle underline">
              Think this is wrong? Ask a person to review
            </button>
          )}
        </div>
      ) : null}

      {!done &&
        !busy &&
        (task.verify === "photo" ? (
          <PhotoButton label={check ? "Retake photo" : task.screenshot ? "Add screenshot" : "Take photo"} onImage={checkPhoto} />
        ) : (
          <Button variant="secondary" className="text-xs" onClick={runDiagnostic}>
            <Cpu className="size-4" /> Run scan
          </Button>
        ))}
    </Card>
  );
}

function RewardPicker({ task, recommended, why, chosen }: { task: PreventionTask; recommended: RewardChoice; why: string; chosen?: RewardChoice }) {
  const choose = useStore((s) => s.chooseReward);
  const season = useStore((s) => (nextContextOf(s) ?? contextOf(s)).season);
  const perk = rewardById(task.perk);
  const cover = COVERS[task.cover];

  const options: { id: RewardChoice; icon: typeof Gift; title: string; detail: string }[] = [
    {
      id: "cover",
      icon: ShieldPlus,
      title: `Extra ${cover.short.toLowerCase()} cover`,
      detail: `+${hkd(coverFor(task.cover, BONUS_COVER_HKD, season))} ${cover.unit} next month`,
    },
    { id: "perk", icon: Gift, title: perk.title, detail: `${perk.partner}${perk.capacity ? ` · ${perk.capacity.toLowerCase()}` : ""}` },
    { id: "points", icon: Wallet, title: `+${task.points} points`, detail: "For cash coupons and vouchers" },
  ];

  if (chosen) {
    const o = options.find((x) => x.id === chosen)!;
    return (
      <p className="flex items-center gap-2 rounded-xl bg-sun/20 p-2.5 text-xs">
        <o.icon className="size-4 shrink-0" /> <span className="font-medium">Reward: {o.title}</span>
        <span className="text-muted">· {o.detail}</span>
      </p>
    );
  }

  return (
    <div className="animate-rise space-y-1.5">
      <p className="text-xs font-medium">Choose your reward</p>
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => choose(task.id, o.id)}
          className={cx(
            "flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition hover:border-teal",
            o.id === recommended ? "border-teal bg-ice/60" : "border-line bg-white",
          )}
        >
          <o.icon className="mt-0.5 size-4 shrink-0 text-teal-dark" />
          <span className="flex-1">
            <span className="block text-xs font-medium">
              {o.title}
              {o.id === recommended && (
                <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10px] text-teal-dark">
                  <Sparkles className="size-3" /> Recommended
                </span>
              )}
            </span>
            <span className="block text-[11px] text-subtle">{o.id === recommended && why ? why : o.detail}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
