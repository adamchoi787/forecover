"use client";

import { Check, Cpu, Gift, RotateCcw, ShieldCheck, Ticket, TrendingUp, Wallet } from "lucide-react";
import { useState } from "react";
import type { Source } from "@/lib/ai";
import { askAI } from "@/lib/client";
import { COVERS } from "@/lib/covers";
import { cx } from "@/lib/format";
import { tasksFor, type PreventionTask } from "@/lib/prevention";
import { earnedIn, MONTHLY_POINTS_CAP, REWARDS, rewardById } from "@/lib/rewards";
import { doneThisCycle, pointsOf, scoreOfState, useStore } from "@/lib/store";
import { PhotoButton } from "../PhotoButton";
import { Button, Card, Pill, SourceBadge, Typing } from "../ui";

export function Prevent() {
  const s = useStore();
  const [tab, setTab] = useState<"earn" | "redeem">("earn");
  const tasks = tasksFor(s.current);
  const done = doneThisCycle(s);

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
            <span>Earned this month</span>
            <span className="tabular-nums">
              {earnedIn(s.verified, s.cycle)}/{MONTHLY_POINTS_CAP} pts
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-sun transition-all duration-500" style={{ width: `${(earnedIn(s.verified, s.cycle) / MONTHLY_POINTS_CAP) * 100}%` }} />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 rounded-full bg-white p-1 text-sm ring-1 ring-line">
        {(["earn", "redeem"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cx("rounded-full py-1.5 transition", tab === t ? "bg-navy font-medium text-white" : "text-subtle")}>
            {t === "earn" ? "Earn points" : "Redeem rewards"}
          </button>
        ))}
      </div>

      {tab === "earn" ? (
        <>
          <p className="px-1 text-xs text-subtle">Only verified actions earn points. Up to {MONTHLY_POINTS_CAP} points a month.</p>
          {tasks.map((t) => (
            <TaskCard key={t.id} task={t} done={done.includes(t.id)} />
          ))}
        </>
      ) : (
        <Rewards />
      )}
    </div>
  );
}

function Rewards() {
  const s = useStore();
  const points = pointsOf(s);

  return (
    <>
      {REWARDS.map((r) => (
        <Card key={r.id} className="flex items-center gap-3 p-3.5">
          <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl", r.kind === "cash" ? "bg-sun/30 text-navy" : "bg-ice text-teal-dark")}>
            {r.kind === "cash" ? <Wallet className="size-5" /> : <Ticket className="size-5" />}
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
                  <p className="text-xs text-subtle">{r.kind === "cash" ? "Added to wallet" : `${r.partner} · valid 60 days`}</p>
                </div>
                {r.kind === "voucher" && <code className="rounded-lg bg-mist px-2 py-1 text-xs font-bold tracking-wider">{x.code}</code>}
              </Card>
            );
          })}
        </>
      )}
    </>
  );
}

type Verdict = { pass: boolean; reason: string; source: Source } | null;

function TaskCard({ task, done }: { task: PreventionTask; done: boolean }) {
  const forceSaved = useStore((s) => s.forceSaved);
  const verifyTask = useStore((s) => s.verifyTask);
  const verified = useStore((s) => s.verified.findLast((v) => v.taskId === task.id && v.cycle === s.cycle));
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [check, setCheck] = useState<Verdict>(null);

  async function checkPhoto(image: string) {
    setPhoto(image);
    setCheck(null);
    setBusy(true);
    const { data, source } = await askAI("verify", { taskId: task.id, image }, forceSaved);
    setBusy(false);
    setCheck({ pass: data.pass, reason: data.reason, source });
    if (data.pass) verifyTask(task.id, data.reason, source);
  }

  async function runDiagnostic() {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 1200));
    setBusy(false);
    verifyTask(task.id, task.id === "batteryScan" ? "Battery health 91%, no swelling detected." : "Cloud backup found from 2 days ago.", "device");
  }

  return (
    <Card className={cx("space-y-3", done && "border-good/40")}>
      <div className="flex items-start gap-3">
        <span className={cx("grid size-9 shrink-0 place-items-center rounded-full", done ? "bg-good text-white" : "bg-ice text-teal-dark")}>
          {done ? <Check className="size-4" /> : task.verify === "photo" ? <ShieldCheck className="size-4" /> : <Cpu className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{task.title}</p>
          <p className="text-xs text-subtle">{task.detail}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <Pill>{COVERS[task.cover].name}</Pill>
            <Pill tone="sun">
              +{task.points} pts
            </Pill>
          </div>
        </div>
      </div>

      {photo && (
        // eslint-disable-next-line @next/next/no-img-element -- local data URL preview
        <img src={photo} alt="Your photo" className="h-36 w-full rounded-xl object-cover" />
      )}

      {busy && (
        <p className="flex items-center gap-2 text-xs text-subtle">
          <Typing /> {task.verify === "photo" ? "Checking your photo with AI vision…" : "Reading from device…"}
        </p>
      )}

      {done && verified ? (
        <div className="animate-rise flex items-start gap-2 rounded-xl bg-good/10 p-2.5 text-xs text-good">
          <TrendingUp className="mt-0.5 size-3.5 shrink-0" />
          <div className="flex-1">
            <p className="font-medium">Verified · +{task.points} points</p>
            <p className="text-good/80">{verified.reason}</p>
            {verified.source === "device" && <p className="mt-1 text-subtle">Simulated here; the native app reads this directly from the phone.</p>}
          </div>
          {verified.source !== "device" && <SourceBadge source={verified.source} />}
        </div>
      ) : check && !check.pass ? (
        <div className="flex items-start gap-2 rounded-xl bg-alert/10 p-2.5 text-xs text-alert">
          <RotateCcw className="mt-0.5 size-3.5 shrink-0" />
          <p className="flex-1">{check.reason}</p>
          <SourceBadge source={check.source} />
        </div>
      ) : null}

      {!done &&
        !busy &&
        (task.verify === "photo" ? (
          <PhotoButton label={check ? "Retake photo" : "Take photo"} onImage={checkPhoto} />
        ) : (
          <Button variant="secondary" className="text-xs" onClick={runDiagnostic}>
            <Cpu className="size-4" /> Run scan
          </Button>
        ))}
    </Card>
  );
}
