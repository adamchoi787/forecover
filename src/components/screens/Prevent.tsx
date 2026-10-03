"use client";

import { Check, Cpu, RotateCcw, ShieldCheck, TrendingUp } from "lucide-react";
import { useState } from "react";
import type { Source } from "@/lib/ai";
import { askAI } from "@/lib/client";
import { COVERS } from "@/lib/covers";
import { cx, hkd } from "@/lib/format";
import { MAX_DISCOUNT, rewardOf, tasksFor, type PreventionTask } from "@/lib/prevention";
import { doneThisCycle, scoreOfState, useStore } from "@/lib/store";
import { PhotoButton } from "../PhotoButton";
import { Button, Card, Pill, SourceBadge, Typing } from "../ui";

export function Prevent() {
  const s = useStore();
  const done = doneThisCycle(s);
  const tasks = tasksFor(s.current);
  const reward = rewardOf(s.budget, done);

  return (
    <div className="space-y-3 bg-mist p-4">
      <section className="rounded-3xl bg-navy p-5 text-white">
        <p className="text-xs text-lilac">Prevent a loss, pay less</p>
        <div className="mt-2 flex items-end justify-between">
          <div>
            <p className="text-3xl font-bold tabular-nums">{scoreOfState(s)}</p>
            <p className="text-xs text-lilac">Protection Score</p>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-sun tabular-nums">−{hkd(reward)}</p>
            <p className="text-xs text-lilac">earned this cycle · max {hkd(s.budget * MAX_DISCOUNT)}</p>
          </div>
        </div>
        <p className="mt-3 text-[11px] leading-snug text-lilac">
          Only verified actions count. Points fade after about three months, and your price never goes above your budget.
        </p>
      </section>

      {tasks.map((t) => (
        <TaskCard key={t.id} task={t} done={done.includes(t.id)} />
      ))}
    </div>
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
              +{task.points} pts · −{hkd(task.rewardHKD)}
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
            <p className="font-medium">Verified · Protection Score +{task.points}</p>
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
