import { z } from "zod";
import type { CoverId } from "./covers";
import type { Allocation, RiskFactor } from "./optimiser";
import { PLANS, priceOf } from "./plans";
import { TASKS, type TaskId } from "./prevention";
import { CHOICE_KEYS, DEFAULT_QUESTIONS, isChoice, matchKeywords, type ChoiceKey, type Profile, type Question, type Season } from "./profile";

/** Contracts shared by the client, the /api/ai route and the saved-reply fallbacks. */

/** Caps model text so a verbose reply is trimmed rather than rejected. */
const text = (max: number) => z.string().transform((s) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s));

const clamp = (min: number, max: number) => z.coerce.number().transform((n) => Math.min(max, Math.max(min, n)));

const reasons = z.record(z.string(), text(200));

export const outputs = {
  questionnaire: z.object({
    intro: text(160),
    questions: z.array(
      z.object({ key: z.enum(["job", "commute", "devices", "plans", "home"]), prompt: text(80), options: z.array(z.object({ value: z.string(), label: text(32) })) }),
    ),
  }),
  interpret: z.object({ answers: z.record(z.string(), z.string()) }),
  onboard: z.object({ message: text(400), reasons }),
  rebalance: z.object({ headline: text(90), rationale: text(300), reasons }),
  verify: z.object({ pass: z.boolean(), confidence: clamp(0, 1), reason: text(300) }),
  claim: z.object({
    damage: text(240),
    severity: z.enum(["none", "minor", "moderate", "severe"]),
    estimateHKD: clamp(0, 50000),
    // The AI may approve or refer to a human. It can never deny a claim.
    decision: z.enum(["approve", "refer_to_human"]),
    reason: text(300),
  }),
};

export interface Inputs {
  questionnaire: { channel: string; month: string };
  interpret: { answers: Partial<Record<ChoiceKey, string>> };
  onboard: { name: string; profile: Profile; season: Season; allocation: Allocation; factors: RiskFactor[]; notes: string[] };
  rebalance: { name: string; month: string; season: Season; trigger: string; current: Allocation; suggested: Allocation; factors: RiskFactor[] };
  verify: { taskId: TaskId; image: string };
  claim: { image: string; limitHKD: number };
}

export type Task = keyof Inputs;
export type Output<T extends Task> = z.infer<(typeof outputs)[T]>;
export type Source = "live" | "saved";
export interface AiResult<T extends Task> {
  data: Output<T>;
  source: Source;
}

const hkd = (n: number) => `HK$${n.toLocaleString("en-HK")}`;

const factorReasons = (factors: RiskFactor[]) =>
  Object.fromEntries(factors.map((f) => [f.cover, `${f.factor}.`])) as Record<CoverId, string>;

/** Saved replies: used in demo mode, offline, or whenever the live AI is slow or returns invalid JSON. */
export const fallbacks: { [T in Task]: (input: Inputs[T]) => Output<T> } = {
  questionnaire: () => ({
    intro: "Five quick taps, then pick a plan. Choose the closest answer, or type your own.",
    questions: DEFAULT_QUESTIONS,
  }),
  interpret: ({ answers }) => ({
    answers: Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, matchKeywords(k as ChoiceKey, v ?? "")])),
  }),
  onboard: ({ name, profile, factors }) => ({
    message: `Thanks${name ? `, ${name}` : ""}. I've split your ${PLANS[profile.plan].name} plan (${hkd(priceOf(profile.plan))}/month) across the ${factors.length} risks that matter most to you right now. You stay in control: nothing changes without your tap.`,
    reasons: factorReasons(factors),
  }),
  rebalance: ({ trigger, factors }) => ({
    headline: trigger,
    rationale: "Your risks are shifting next month, so I'd move budget to where a loss is now most likely. Same price, better-aimed cover. You decide.",
    reasons: factorReasons(factors),
  }),
  verify: ({ taskId }) => ({
    pass: true,
    confidence: 0.94,
    reason: `${TASKS.find((t) => t.id === taskId)?.title ?? "Task"} verified from your photo.`,
  }),
  claim: ({ limitHKD }) => ({
    damage: "Cracked front screen, display still working",
    severity: "moderate",
    estimateHKD: Math.min(1200, limitHKD),
    decision: "approve",
    reason: "Visible impact crack across the glass with no signs of photo editing. Typical screen replacement cost.",
  }),
};

/** Keeps every AI reply inside what the app understands, filling any gaps from the saved reply. */
export function normalise<T extends Task>(task: T, input: Inputs[T], data: Output<T>): Output<T> {
  const saved = fallbacks[task](input);

  if (task === "questionnaire") {
    const ai = data as Output<"questionnaire">;
    const questions = DEFAULT_QUESTIONS.map((fallback): Question => {
      const q = ai.questions.find((x) => x.key === fallback.key);
      const options = (q?.options ?? []).filter(
        (o, i, all) => isChoice(fallback.key, o.value) && all.findIndex((x) => x.value === o.value) === i,
      );
      return q && options.length >= 2 ? { key: fallback.key, prompt: q.prompt, options } : fallback;
    });
    return { intro: ai.intro, questions } as Output<T>;
  }

  if (task === "interpret") {
    const ai = (data as Output<"interpret">).answers;
    const offline = (saved as Output<"interpret">).answers;
    const keys = CHOICE_KEYS.filter((k) => k in offline);
    return { answers: Object.fromEntries(keys.map((k) => [k, isChoice(k, ai[k]) ? ai[k] : offline[k]])) } as Output<T>;
  }

  if ("reasons" in data) {
    const fill = (saved as { reasons: Record<string, string> }).reasons;
    return { ...data, reasons: Object.fromEntries(Object.keys(fill).map((c) => [c, data.reasons[c] || fill[c]])) };
  }

  return data;
}
