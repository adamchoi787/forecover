"use client";

import { useEffect, useRef, useState } from "react";
import type { Output, Source } from "@/lib/ai";
import { askAI } from "@/lib/client";
import { cx, hkd } from "@/lib/format";
import { suggest, type Allocation } from "@/lib/optimiser";
import { QUESTIONS, type Profile } from "@/lib/profile";
import { personaOf, useStore } from "@/lib/store";
import { CoverRows, Donut, Legend } from "../Bundle";
import { Button, Card, SourceBadge, Typing } from "../ui";

interface Msg {
  from: "ai" | "user";
  text: string;
}

interface Result extends Output<"onboard"> {
  allocation: Allocation;
  profile: Profile;
  source: Source;
}

const TYPING_MS = 450;

export function Onboarding() {
  const persona = useStore(personaOf);
  const forceSaved = useStore((s) => s.forceSaved);
  const finish = useStore((s) => s.finishOnboarding);

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<Profile>>({});
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(true);
  const [result, setResult] = useState<Result | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setMsgs([{ from: "ai", text: QUESTIONS[0].prompt }]);
      setBusy(false);
    }, TYPING_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy, result]);

  const question = QUESTIONS[step];

  async function answer(value: Profile[keyof Profile], label: string) {
    const next = { ...answers, [question.key]: value };
    setAnswers(next);
    setMsgs((m) => [...m, { from: "user", text: label }]);
    setBusy(true);

    if (step < QUESTIONS.length - 1) {
      setTimeout(() => {
        setMsgs((m) => [...m, { from: "ai", text: `${question.ack} ${QUESTIONS[step + 1].prompt}` }]);
        setStep(step + 1);
        setBusy(false);
      }, TYPING_MS);
      return;
    }

    setStep(QUESTIONS.length);
    const profile = next as Profile;
    const { allocation, factors } = suggest(profile, { ...persona.current, plans: profile.plans });
    const { data, source } = await askAI("onboard", { name: persona.name, profile, allocation, factors }, forceSaved);
    setResult({ ...data, allocation, profile, source });
    setBusy(false);
  }

  return (
    <div className="flex min-h-full flex-col bg-mist">
      <div className="flex-1 space-y-3 p-4">
        {msgs.map((m, i) => (
          <div key={i} className={cx("flex animate-rise", m.from === "user" && "justify-end")}>
            <p
              className={cx(
                "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                m.from === "ai" ? "rounded-tl-sm bg-white text-navy shadow-sm" : "rounded-tr-sm bg-navy text-white",
              )}
            >
              {m.text}
            </p>
          </div>
        ))}

        {busy && (
          <div className="flex items-center gap-2 rounded-2xl bg-white px-3.5 py-3 shadow-sm w-fit">
            <Typing />
            {step === QUESTIONS.length && <span className="text-xs text-subtle">Building your bundle…</span>}
          </div>
        )}

        {result && (
          <div className="animate-rise space-y-3">
            <p className="max-w-[82%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-sm leading-relaxed shadow-sm">{result.message}</p>
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium tracking-wider text-subtle uppercase">Your bundle</span>
                <SourceBadge source={result.source} />
              </div>
              <div className="flex items-center gap-4">
                <Donut allocation={result.allocation} size={104} label={hkd(result.profile.budget)} sub="per month" />
                <div className="flex-1">
                  <Legend allocation={result.allocation} />
                </div>
              </div>
              <CoverRows allocation={result.allocation} reasons={result.reasons} />
            </Card>
          </div>
        )}
        <div ref={bottom} />
      </div>

      <div className="sticky bottom-0 border-t border-line bg-white/95 p-3 backdrop-blur">
        {result ? (
          <Button className="w-full" onClick={() => finish(result)}>
            Start my cover
          </Button>
        ) : question && !busy ? (
          <div className="flex flex-wrap gap-2">
            {question.options.map((o) => (
              <button
                key={String(o.value)}
                onClick={() => answer(o.value, o.label)}
                className={cx(
                  "rounded-full border px-3.5 py-2 text-sm transition hover:border-teal hover:bg-ice",
                  persona.profile[question.key] === o.value ? "border-teal/60 bg-ice/60" : "border-line bg-white",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="py-2 text-center text-xs text-subtle">Forecover is thinking…</p>
        )}
      </div>
    </div>
  );
}
