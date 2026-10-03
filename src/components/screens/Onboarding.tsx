"use client";

import { ArrowRight, PenLine } from "lucide-react";
import { useEffect, useState } from "react";
import type { AiResult, Output, Source } from "@/lib/ai";
import { askAI } from "@/lib/client";
import { cx, hkd } from "@/lib/format";
import { suggest, type Allocation } from "@/lib/optimiser";
import { BUDGET_OPTIONS, CHOICE_KEYS, labelFor, parseBudget, type ChoiceKey, type Profile, type Question, type Season } from "@/lib/profile";
import { personaOf, useStore } from "@/lib/store";
import { CoverRows, Donut, Legend } from "../Bundle";
import { IdentityCheck } from "../IdentityCheck";
import { AiLine, Button, Card, SourceBadge, Typing } from "../ui";

type Key = ChoiceKey | "budget";

interface Form {
  intro: string;
  questions: Question[];
  source: Source;
}

interface Result extends Output<"onboard"> {
  allocation: Allocation;
  profile: Profile;
  season: Season;
  source: Source;
  understood: { text: string; label: string }[];
}

const TOTAL = CHOICE_KEYS.length + 1;

const questionnaires = new Map<string, Promise<AiResult<"questionnaire">>>();

/**
 * Fetches the AI-written questionnaire once per channel and caches it, so it can be
 * prefetched on app load and appears instantly on stage. Failed live fetches are retried next time.
 */
export function loadQuestionnaire(embedded: boolean, month: string, forceSaved: boolean) {
  const channel = embedded ? "DashGo, a Hong Kong food delivery app (its riders)" : "the Forecover app (young Hong Kong workers, renters and travellers)";
  const key = `${channel}|${month}|${forceSaved}`;
  if (!questionnaires.has(key)) {
    const request = askAI("questionnaire", { channel, month }, forceSaved).then((r) => {
      if (r.source === "saved" && !forceSaved) questionnaires.delete(key);
      return r;
    });
    questionnaires.set(key, request);
  }
  return questionnaires.get(key)!;
}

/** Onboarding: a short AI-written multiple-choice questionnaire. Every question also takes a typed answer. */
export function Onboarding() {
  const persona = useStore(personaOf);
  const forceSaved = useStore((s) => s.forceSaved);
  const embedded = useStore((s) => s.frame === "embed");
  const finish = useStore((s) => s.finishOnboarding);

  const [form, setForm] = useState<Form | null>(null);
  const [picked, setPicked] = useState<Partial<Record<ChoiceKey, string>>>({});
  const [budget, setBudget] = useState<number | null>(null);
  // A key present here means "Other" is open for that question.
  const [typed, setTyped] = useState<Partial<Record<Key, string>>>({});
  const [building, setBuilding] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let live = true;
    loadQuestionnaire(embedded, persona.current.month, forceSaved).then(({ data, source }) => {
      if (live) setForm({ ...data, source });
    });
    return () => {
      live = false;
    };
  }, [embedded, forceSaved, persona]);

  const typedBudget = typed.budget !== undefined ? parseBudget(typed.budget) : null;
  const finalBudget = typed.budget !== undefined ? typedBudget : budget;
  const answered = CHOICE_KEYS.filter((k) => picked[k] || typed[k]?.trim()).length + (finalBudget ? 1 : 0);

  const pick = (key: ChoiceKey, value: string) => {
    setPicked((p) => ({ ...p, [key]: value }));
    setTyped(({ [key]: _, ...rest }) => rest);
  };
  const openOther = (key: Key) => {
    if (key === "budget") setBudget(null);
    else setPicked(({ [key]: _, ...rest }) => rest);
    setTyped((t) => ({ ...t, [key]: t[key] ?? "" }));
  };

  async function submit() {
    setBuilding(true);
    const free = Object.fromEntries(
      CHOICE_KEYS.filter((k) => !picked[k] && typed[k]?.trim()).map((k) => [k, typed[k]!.trim()]),
    ) as Partial<Record<ChoiceKey, string>>;
    const mapped = Object.keys(free).length ? (await askAI("interpret", { answers: free }, forceSaved)).data.answers : {};

    const profile = { ...picked, ...mapped, budget: finalBudget! } as Profile;
    const { allocation, factors } = suggest(profile, { ...persona.current, plans: profile.plans });
    const { data, source } = await askAI(
      "onboard",
      { name: persona.name, profile, season: persona.current.season, allocation, factors, notes: Object.values(free) },
      forceSaved,
    );
    const understood = (Object.entries(free) as [ChoiceKey, string][]).map(([k, text]) => ({ text, label: labelFor(k, profile[k]) }));
    setResult({ ...data, allocation, profile, season: persona.current.season, source, understood });
    setBuilding(false);
  }

  if (result) return <BundleResult result={result} onStart={() => finish(result)} />;

  return (
    <div className="flex min-h-full flex-col bg-mist">
      <div className="flex-1 space-y-3 p-4">
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Let&apos;s set up your cover</h2>
            <SourceBadge source={form?.source ?? null} />
          </div>
          {form ? <p className="text-sm text-muted">{form.intro}</p> : <div className="mt-1 h-4 w-4/5 animate-pulse rounded bg-line" />}
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-teal transition-all duration-300" style={{ width: `${(answered / TOTAL) * 100}%` }} />
          </div>
        </div>

        {form
          ? form.questions.map((q, i) => (
              <QuestionCard
                key={q.key}
                n={i + 1}
                prompt={q.prompt}
                options={q.options}
                selected={picked[q.key]}
                hint={persona.profile[q.key]}
                other={typed[q.key]}
                onPick={(v) => pick(q.key, v)}
                onOther={() => openOther(q.key)}
                onType={(v) => setTyped((t) => ({ ...t, [q.key]: v }))}
              />
            ))
          : Array.from({ length: CHOICE_KEYS.length }, (_, i) => <Card key={i} className="h-28 animate-pulse" />)}

        {form && (
          <QuestionCard
            n={TOTAL}
            prompt="What monthly budget feels comfortable?"
            options={BUDGET_OPTIONS.map((b) => ({ value: String(b), label: hkd(b) }))}
            selected={budget ? String(budget) : undefined}
            hint={String(persona.profile.budget)}
            other={typed.budget}
            otherPlaceholder="Amount in HK$ (40–200)"
            otherNote={typed.budget?.trim() ? (typedBudget ? `We'll use ${hkd(typedBudget)}` : "Enter a number") : undefined}
            onPick={(v) => {
              setBudget(Number(v));
              setTyped(({ budget: _, ...rest }) => rest);
            }}
            onOther={() => openOther("budget")}
            onType={(v) => setTyped((t) => ({ ...t, budget: v }))}
          />
        )}
      </div>

      <div className="sticky bottom-0 space-y-2 border-t border-line bg-white/95 p-3 backdrop-blur">
        {building ? (
          <p className="flex items-center justify-center gap-2 py-2.5 text-sm text-subtle">
            <Typing /> Building your bundle…
          </p>
        ) : (
          <Button className="w-full" disabled={answered < TOTAL} onClick={submit}>
            {answered < TOTAL ? `${answered} of ${TOTAL} answered` : "Build my bundle"}
            {answered === TOTAL && <ArrowRight className="size-4" />}
          </Button>
        )}
      </div>
    </div>
  );
}

interface QuestionProps {
  n: number;
  prompt: string;
  options: { value: string; label: string }[];
  selected?: string;
  /** The demo persona's answer, softly highlighted for the presenter. */
  hint: string;
  other?: string;
  otherPlaceholder?: string;
  otherNote?: string;
  onPick: (value: string) => void;
  onOther: () => void;
  onType: (value: string) => void;
}

function QuestionCard({ n, prompt, options, selected, hint, other, otherPlaceholder, otherNote, onPick, onOther, onType }: QuestionProps) {
  const chip = (active: boolean, suggested = false) =>
    cx(
      "rounded-full border px-3 py-1.5 text-sm transition",
      active ? "border-navy bg-navy text-white" : suggested ? "border-teal/60 bg-ice/60 hover:border-teal" : "border-line bg-white hover:border-teal",
    );

  return (
    <Card className="animate-rise space-y-2.5 p-3.5">
      <p className="text-sm font-medium">
        <span className="mr-1.5 text-teal-dark">{n}.</span>
        {prompt}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o.value} onClick={() => onPick(o.value)} className={chip(selected === o.value, !selected && other === undefined && hint === o.value)}>
            {o.label}
          </button>
        ))}
        <button onClick={onOther} className={cx(chip(other !== undefined), "inline-flex items-center gap-1")}>
          <PenLine className="size-3.5" /> Other
        </button>
      </div>
      {other !== undefined && (
        <div>
          <input
            autoFocus
            value={other}
            onChange={(e) => onType(e.target.value)}
            placeholder={otherPlaceholder ?? "Type your answer"}
            inputMode={otherPlaceholder ? "numeric" : "text"}
            className="w-full rounded-xl border border-line bg-mist px-3 py-2 text-sm focus:border-teal focus:outline-none"
          />
          {otherNote && <p className="mt-1 text-xs text-subtle">{otherNote}</p>}
        </div>
      )}
    </Card>
  );
}

function BundleResult({ result, onStart }: { result: Result; onStart: () => void }) {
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
            <span className="text-xs font-medium tracking-wider text-subtle uppercase">{hkd(result.profile.budget)} per month</span>
            <SourceBadge source={result.source} />
          </div>
          <div className="flex items-center gap-4">
            <Donut allocation={result.allocation} size={104} label={hkd(result.profile.budget)} sub="per month" />
            <div className="flex-1">
              <Legend allocation={result.allocation} />
            </div>
          </div>
          <CoverRows allocation={result.allocation} reasons={result.reasons} season={result.season} />
        </Card>
        <IdentityCheck
          people={[
            { id: "self", label: "You" },
            ...(result.allocation.helper ? [{ id: "helper", label: "Your domestic helper" }] : []),
          ]}
        />
      </div>
      <div className="sticky bottom-0 border-t border-line bg-white/95 p-3 backdrop-blur">
        <Button className="w-full" onClick={onStart}>
          Start my cover
        </Button>
      </div>
    </div>
  );
}
