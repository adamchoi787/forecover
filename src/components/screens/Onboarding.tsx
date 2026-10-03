"use client";

import { ArrowLeft, ArrowRight, Check, HelpCircle, PenLine, Plus, SlidersHorizontal, Sparkles, Undo2 } from "lucide-react";
import { useState } from "react";
import type { Output, Source } from "@/lib/ai";
import { askAI } from "@/lib/client";
import { contextFor, type Context } from "@/lib/context";
import { COVERS, type CoverId } from "@/lib/covers";
import { cx, hkd } from "@/lib/format";
import { suggest, type Allocation } from "@/lib/optimiser";
import { PLANS, priceOf, recommendPlan, type PlanId } from "@/lib/plans";
import {
  AREAS,
  describeAnswers,
  labelFor,
  questionsFor,
  UNKNOWN,
  type Answers,
  type AreaId,
  type Profile,
  type Question,
  type QuestionKey,
} from "@/lib/profile";
import { personaOf, useStore } from "@/lib/store";
import { plansForAnswers, type UserPlan } from "@/lib/userPlans";
import { CoverRows, Donut, Legend } from "../Bundle";
import { BundleEditor } from "../BundleEditor";
import { IdentityCheck } from "../IdentityCheck";
import { NeedBox } from "../NeedBox";
import { PlanPicker } from "../PlanPicker";
import { AiLine, Button, Card, Pill, SourceBadge, Typing } from "../ui";

interface Result extends Output<"onboard"> {
  allocation: Allocation;
  profile: Profile;
  plans: UserPlan[];
  context: Context;
  source: Source;
  understood: { text: string; label: string }[];
  customised?: boolean;
}

/** How the AI read a typed answer. Readings below this confidence are confirmed with the user. */
interface Reading {
  text: string;
  value: string;
  confidence: number;
  confirmed?: boolean;
}

const CONFIDENT = 0.7;
const FOLLOW_UPS_PER_TAP = 3;

/** Onboarding: pick the areas you care about, then an open-ended questionnaire for just those areas. */
export function Onboarding() {
  const persona = useStore(personaOf);
  const forceSaved = useStore((s) => s.forceSaved);
  const finish = useStore((s) => s.finishOnboarding);

  const [step, setStep] = useState<"areas" | "questions">("areas");
  const [areas, setAreas] = useState<AreaId[]>([]);
  const [requested, setRequested] = useState<CoverId[]>([]);
  const [picked, setPicked] = useState<Answers>({});
  const [typed, setTyped] = useState<Partial<Record<QuestionKey, string>>>({});
  const [readings, setReadings] = useState<Partial<Record<QuestionKey, Reading>>>({});
  const [extra, setExtra] = useState<{ key: QuestionKey; prompt: string }[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [plan, setPlan] = useState<PlanId | null>(null);
  const [building, setBuilding] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [customising, setCustomising] = useState(false);

  // Questions shown: first-round questions for the chosen areas, plus follow-ups the user asked for.
  const second = questionsFor(areas, picked, 2);
  const followUps = extra.flatMap((e) => {
    const q = second.find((x) => x.key === e.key);
    return q ? [{ ...q, prompt: e.prompt }] : [];
  });
  const shown: Question[] = [...questionsFor(areas, picked, 1), ...followUps];
  const candidates = second.filter((q) => !extra.some((e) => e.key === q.key));
  const unchosenAreas = AREAS.filter((a) => !areas.includes(a.id));

  const isAnswered = (key: QuestionKey) => !!picked[key]?.length || !!typed[key]?.trim();
  const answered = shown.filter((q) => isAnswered(q.key)).length;
  const isUnsure = (r?: Reading) => !!r && !r.confirmed && (r.value === UNKNOWN || r.confidence < CONFIDENT);
  const toCheck = shown.filter((q) => {
    const r = readings[q.key];
    return r && r.text === typed[q.key]?.trim() && isUnsure(r);
  }).length;
  const complete = answered === shown.length && !!plan;

  const clearTyped = (key: QuestionKey) => {
    setTyped(({ [key]: _t, ...rest }) => rest);
    setReadings(({ [key]: _r, ...rest }) => rest);
  };

  const pick = (q: Question, value: string) => {
    setPicked((p) => {
      const current = p[q.key] ?? [];
      const isExclusive = (v: string) => v === UNKNOWN || !!q.options.find((o) => o.value === v)?.exclusive;
      let next: string[];
      if (!q.multi) next = current.includes(value) ? [] : [value];
      else if (current.includes(value)) next = current.filter((v) => v !== value);
      else if (isExclusive(value)) next = [value];
      else next = [...current.filter((v) => !isExclusive(v)), value];
      return { ...p, [q.key]: next };
    });
    if (!q.multi) clearTyped(q.key);
  };

  async function askMore() {
    setLoadingMore(true);
    const { data } = await askAI(
      "followups",
      { areas, answered: describeAnswers(picked), candidates: candidates.map((q) => ({ key: q.key, prompt: q.prompt })), max: FOLLOW_UPS_PER_TAP },
      forceSaved,
    );
    setExtra((e) => [...e, ...(data.questions as { key: QuestionKey; prompt: string }[])]);
    setLoadingMore(false);
  }

  async function build() {
    setBuilding(true);

    // Read any typed answers we haven't read yet; stop to confirm the ones we're unsure about.
    const fresh = Object.fromEntries(
      shown.filter((q) => typed[q.key]?.trim() && readings[q.key]?.text !== typed[q.key]!.trim()).map((q) => [q.key, typed[q.key]!.trim()]),
    ) as Partial<Record<QuestionKey, string>>;
    let all = readings;
    if (Object.keys(fresh).length) {
      const { data } = await askAI("interpret", { answers: fresh }, forceSaved);
      const read = Object.fromEntries(Object.entries(data.answers).map(([k, r]) => [k, { text: fresh[k as QuestionKey]!, ...r }])) as Partial<
        Record<QuestionKey, Reading>
      >;
      all = { ...readings, ...read };
      setReadings(all);
      if (Object.values(read).some(isUnsure)) {
        setBuilding(false);
        return;
      }
    }

    const answers: Answers = { ...picked };
    for (const q of shown) {
      const r = all[q.key];
      if (r && typed[q.key]?.trim()) answers[q.key] = q.multi ? [...new Set([...(answers[q.key] ?? []), r.value])] : [r.value];
    }
    const profile: Profile = { areas, answers, plan: plan!, requested };
    const plans = plansForAnswers(persona.plans, answers, 0);
    const context = contextFor(0, plans);
    const { allocation, factors } = suggest(profile, context);
    const notes = Object.values(all).map((r) => r!.text);
    const { data, source } = await askAI("onboard", { name: persona.name, profile, season: context.season, allocation, factors, notes }, forceSaved);
    const understood = (Object.entries(all) as [QuestionKey, Reading][]).map(([k, r]) => ({ text: r.text, label: labelFor(k, r.value) }));
    setResult({ ...data, allocation, profile, plans, context, source, understood });
    setBuilding(false);
  }

  if (result && customising) {
    return (
      <BundleEditor
        initialPlan={result.profile.plan}
        initialAllocation={result.allocation}
        suggestFor={(p) => suggest(result.profile, result.context, p).allocation}
        reasons={result.reasons}
        context={result.context}
        confirmLabel="Use this bundle"
        onConfirm={(p, allocation) => {
          setResult({
            ...result,
            profile: { ...result.profile, plan: p },
            allocation,
            customised: true,
            message: "Here's the bundle you built. The AI suggestion stays one tap away, and you can change it any month.",
          });
          setCustomising(false);
        }}
        secondary={{ label: "Back", onClick: () => setCustomising(false) }}
      >
        <div>
          <h2 className="text-lg font-bold">Customise your bundle</h2>
          <p className="text-sm text-muted">Change plan, add or remove covers. The AI suggestion stays marked on each one.</p>
        </div>
      </BundleEditor>
    );
  }

  if (result) {
    return <BundleResult result={result} onStart={() => finish(result)} onCustomise={() => setCustomising(true)} onEditAnswers={() => setResult(null)} />;
  }

  if (step === "areas") {
    return (
      <AreaPicker
        selected={areas}
        hint={persona.profile.areas}
        requested={requested}
        onToggle={(id) => setAreas((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))}
        onRequest={(cover) => setRequested((r) => [...new Set([...r, cover])])}
        onNext={() => setStep("questions")}
      />
    );
  }

  return (
    <div className="flex min-h-full flex-col bg-mist">
      <div className="flex-1 space-y-3 p-4">
        <div>
          <button onClick={() => setStep("areas")} className="mb-1 inline-flex items-center gap-1 text-xs text-teal-dark">
            <ArrowLeft className="size-3.5" /> Areas
          </button>
          <h2 className="text-lg font-bold">A few questions</h2>
          <div className="mt-1 flex flex-wrap gap-1">
            {areas.map((a) => (
              <Pill key={a} tone="teal">
                {AREAS.find((x) => x.id === a)!.label}
              </Pill>
            ))}
            {requested.map((c) => (
              <Pill key={c} tone="sun">
                {COVERS[c].short}
              </Pill>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-subtle">Pick any that apply, type your own, or say you&apos;re not sure.</p>
        </div>

        {shown.map((q, i) => (
          <QuestionCard
            key={q.key}
            n={i + 1}
            question={q}
            selected={picked[q.key] ?? []}
            hint={persona.profile.answers[q.key] ?? []}
            other={typed[q.key]}
            reading={readings[q.key]?.text === typed[q.key]?.trim() ? readings[q.key] : undefined}
            onPick={(v) => pick(q, v)}
            onOther={() => setTyped((t) => ({ ...t, [q.key]: t[q.key] ?? "" }))}
            onType={(v) => setTyped((t) => ({ ...t, [q.key]: v }))}
            onConfirm={() => setReadings((r) => ({ ...r, [q.key]: { ...r[q.key]!, confirmed: true } }))}
          />
        ))}

        <Card className="space-y-2 p-3.5">
          {candidates.length > 0 ? (
            <>
              <p className="text-sm font-medium">Want cover that fits even better?</p>
              <p className="text-xs text-subtle">The AI picks the most useful follow-up questions for your answers. Skip any time.</p>
              <Button variant="secondary" className="w-full text-xs" disabled={loadingMore} onClick={askMore}>
                {loadingMore ? <Typing /> : <Sparkles className="size-4 text-teal-dark" />} Ask me more
              </Button>
            </>
          ) : (
            <p className="text-sm font-medium">That&apos;s everything we need for these areas.</p>
          )}
          {unchosenAreas.length > 0 && (
            <div>
              <p className="mt-1 text-xs text-subtle">Add another area</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {unchosenAreas.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => setAreas((x) => [...x, a.id])}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-xs hover:border-teal"
                  >
                    <Plus className="size-3" /> {a.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="animate-rise space-y-2.5 p-3.5">
          <p className="text-sm font-medium">Choose your plan</p>
          <PlanPicker selected={plan ?? undefined} recommended={recommendPlan(areas, picked)} onSelect={setPlan} />
          <p className="text-[11px] text-subtle">Fixed monthly price. AI spreads it across your covers; change plan any month.</p>
        </Card>
      </div>

      <div className="sticky bottom-0 space-y-2 border-t border-line bg-white/95 p-3 backdrop-blur">
        {building ? (
          <p className="flex items-center justify-center gap-2 py-2.5 text-sm text-subtle">
            <Typing /> Building your bundle…
          </p>
        ) : (
          <Button className="w-full" disabled={!complete || toCheck > 0} onClick={build}>
            {toCheck
              ? `Check ${toCheck} answer${toCheck > 1 ? "s" : ""} we weren't sure about`
              : answered < shown.length
                ? `${answered} of ${shown.length} answered`
                : !plan
                  ? "Choose a plan"
                  : "Build my bundle"}
            {complete && !toCheck && <ArrowRight className="size-4" />}
          </Button>
        )}
      </div>
    </div>
  );
}

function AreaPicker({
  selected,
  hint,
  requested,
  onToggle,
  onRequest,
  onNext,
}: {
  selected: AreaId[];
  hint: AreaId[];
  requested: CoverId[];
  onToggle: (id: AreaId) => void;
  onRequest: (cover: CoverId) => void;
  onNext: () => void;
}) {
  return (
    <div className="flex min-h-full flex-col bg-mist">
      <div className="flex-1 space-y-3 p-4">
        <div>
          <h2 className="text-lg font-bold">What do you want to protect?</h2>
          <p className="text-sm text-muted">Pick any. We&apos;ll only ask about what you choose, and you can add more later.</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {AREAS.map((a) => {
            const on = selected.includes(a.id);
            return (
              <button
                key={a.id}
                onClick={() => onToggle(a.id)}
                className={cx(
                  "relative rounded-xl border p-3 text-left transition",
                  on ? "border-navy bg-navy text-white" : hint.includes(a.id) ? "border-teal/60 bg-ice/60" : "border-line bg-white hover:border-teal",
                )}
              >
                {on && <Check className="absolute top-2.5 right-2.5 size-4 text-teal" />}
                <p className="text-sm font-medium">{a.label}</p>
                <p className={cx("text-[11px]", on ? "text-lilac" : "text-subtle")}>{a.hint}</p>
              </button>
            );
          })}
        </div>
        <Card className="p-3.5">
          <p className="mb-2 text-sm font-medium">Something else?</p>
          <NeedBox compact onMatch={onRequest} />
          {requested.length > 0 && <p className="mt-2 text-xs text-subtle">Added: {requested.map((c) => COVERS[c].name).join(", ")}</p>}
        </Card>
      </div>
      <div className="sticky bottom-0 border-t border-line bg-white/95 p-3 backdrop-blur">
        <Button className="w-full" disabled={!selected.length && !requested.length} onClick={onNext}>
          {selected.length || requested.length ? "Continue" : "Pick at least one"} <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}

interface QuestionProps {
  n: number;
  question: Question;
  selected: string[];
  /** The demo persona's answers, softly highlighted for the presenter. */
  hint: string[];
  other?: string;
  reading?: Reading;
  onPick: (value: string) => void;
  onOther: () => void;
  onType: (value: string) => void;
  onConfirm: () => void;
}

function QuestionCard({ n, question, selected, hint, other, reading, onPick, onOther, onType, onConfirm }: QuestionProps) {
  const chip = (active: boolean, suggested = false) =>
    cx(
      "rounded-full border px-3 py-1.5 text-sm transition",
      active ? "border-navy bg-navy text-white" : suggested ? "border-teal/60 bg-ice/60 hover:border-teal" : "border-line bg-white hover:border-teal",
    );
  const unsure = reading && !reading.confirmed && (reading.value === UNKNOWN || reading.confidence < CONFIDENT);

  return (
    <Card className="animate-rise space-y-2.5 p-3.5">
      <p className="text-sm font-medium">
        <span className="mr-1.5 text-teal-dark">{n}.</span>
        {question.prompt}
        {question.multi && <span className="ml-1.5 text-xs font-normal text-subtle">Pick any</span>}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {question.options.map((o) => (
          <button key={o.value} onClick={() => onPick(o.value)} className={chip(selected.includes(o.value), !selected.length && hint.includes(o.value))}>
            {o.label}
          </button>
        ))}
        <button onClick={() => onPick(UNKNOWN)} className={cx(chip(selected.includes(UNKNOWN)), "inline-flex items-center gap-1")}>
          <HelpCircle className="size-3.5" /> Not sure
        </button>
        <button onClick={onOther} className={cx(chip(other !== undefined), "inline-flex items-center gap-1")}>
          <PenLine className="size-3.5" /> Other
        </button>
      </div>
      {other !== undefined && (
        <input
          autoFocus
          value={other}
          onChange={(e) => onType(e.target.value)}
          placeholder="Type your answer"
          className="w-full rounded-xl border border-line bg-mist px-3 py-2 text-sm focus:border-teal focus:outline-none"
        />
      )}
      {unsure && (
        <div className="rounded-xl bg-sun/20 p-2.5 text-xs">
          {reading.value === UNKNOWN ? (
            <p>
              We couldn&apos;t match &ldquo;{reading.text}&rdquo;. Pick the closest option above, or choose <b>Not sure</b>.
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <p className="flex-1">
                We read &ldquo;{reading.text}&rdquo; as <b>{labelFor(question.key, reading.value)}</b>. Right?
              </p>
              <button onClick={onConfirm} className="rounded-full bg-navy px-2.5 py-1 text-white">
                Yes
              </button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

interface ResultProps {
  result: Result;
  onStart: () => void;
  onCustomise: () => void;
  onEditAnswers: () => void;
}

function BundleResult({ result, onStart, onCustomise, onEditAnswers }: ResultProps) {
  return (
    <div className="flex min-h-full flex-col bg-mist">
      <div className="animate-rise flex-1 space-y-3 p-4">
        <h2 className="text-lg font-bold">Your bundle</h2>
        <p className="text-sm text-muted">{result.message}</p>
        {result.understood.length > 0 && (
          <Card className="space-y-1 bg-ice/60 p-3">
            {result.understood.map((u) => (
              <AiLine key={u.text}>
                &ldquo;{u.text}&rdquo; → <span className="font-medium text-navy">{u.label}</span>
              </AiLine>
            ))}
          </Card>
        )}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wider text-subtle uppercase">
              {PLANS[result.profile.plan].name} · {hkd(priceOf(result.profile.plan))} per month
            </span>
            {result.customised ? <Pill tone="sun">Customised by you</Pill> : <SourceBadge source={result.source} />}
          </div>
          <div className="flex items-center gap-4">
            <Donut allocation={result.allocation} size={104} label={hkd(priceOf(result.profile.plan))} sub="per month" />
            <div className="flex-1">
              <Legend allocation={result.allocation} />
            </div>
          </div>
          <CoverRows allocation={result.allocation} reasons={result.reasons} season={result.context.season} />
        </Card>
        <IdentityCheck people={[{ id: "self", label: "You" }, ...(result.allocation.helper ? [{ id: "helper", label: "Your domestic helper" }] : [])]} />
      </div>
      <div className="sticky bottom-0 space-y-2 border-t border-line bg-white/95 p-3 backdrop-blur">
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1 text-xs" onClick={onCustomise}>
            <SlidersHorizontal className="size-4" /> Customise
          </Button>
          <Button variant="secondary" className="flex-1 text-xs" onClick={onEditAnswers}>
            <Undo2 className="size-4" /> Edit answers
          </Button>
        </div>
        <Button className="w-full" onClick={onStart}>
          Start my cover
        </Button>
      </div>
    </div>
  );
}
