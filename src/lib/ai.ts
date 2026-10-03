import { z } from "zod";
import { COVERS, type CoverId } from "./covers";
import type { Allocation, RiskFactor } from "./optimiser";
import { PLANS, priceOf } from "./plans";
import { isChoice, matchKeywords, UNKNOWN, type AreaId, type Profile, type QuestionKey, type Season } from "./profile";
import type { RewardChoice } from "./rewards";

/** Contracts shared by the client, the /api/ai route and the saved-reply fallbacks. */

/** Caps model text so a verbose reply is trimmed rather than rejected. */
const text = (max: number) => z.string().transform((s) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s));

const clamp = (min: number, max: number) => z.coerce.number().transform((n) => Math.min(max, Math.max(min, n)));

const reasons = z.record(z.string(), text(200));

const action = z.object({ cover: z.string(), title: text(60), detail: text(120), criteria: text(220), screenshot: z.boolean().catch(false) });

export const outputs = {
  followups: z.object({ questions: z.array(z.object({ key: z.string(), prompt: text(80) })) }),
  interpret: z.object({ answers: z.record(z.string(), z.object({ value: z.string(), confidence: clamp(0, 1) })) }),
  match: z.object({ cover: z.string().nullable().catch(null), summary: text(140) }),
  onboard: z.object({ message: text(400), reasons }),
  rebalance: z.object({ headline: text(90), rationale: text(300), reasons }),
  verify: z.object({
    pass: z.boolean(),
    confidence: clamp(0, 1),
    reason: text(300),
    // Which reward this user is likely to value most, and why.
    reward: z.enum(["cover", "perk", "points"]).catch("points"),
    rewardWhy: text(140).catch(""),
  }),
  prevent: z.object({ actions: z.array(action) }),
  propose: action.extend({ verifiable: z.boolean(), reason: text(200) }),
  claim: z.object({
    finding: text(240),
    severity: z.enum(["none", "minor", "moderate", "severe"]),
    estimateHKD: clamp(0, 100000),
    // The AI may approve or refer to a human. It can never deny a claim.
    decision: z.enum(["approve", "refer_to_human"]),
    reason: text(300),
  }),
};

export interface SavedAction {
  cover: CoverId;
  title: string;
  detail: string;
  criteria: string;
  screenshot?: boolean;
}

export interface Inputs {
  followups: { areas: AreaId[]; answered: string; candidates: { key: QuestionKey; prompt: string }[]; max: number };
  interpret: { answers: Partial<Record<QuestionKey, string>> };
  match: { text: string };
  onboard: { name: string; profile: Profile; season: Season; allocation: Allocation; factors: RiskFactor[]; notes: string[] };
  rebalance: { name: string; month: string; season: Season; trigger: string; current: Allocation; suggested: Allocation; factors: RiskFactor[] };
  verify: {
    title: string;
    criteria: string;
    screenshot?: boolean;
    image: string;
    /** Short description of the user, for the reward recommendation. */
    user: string;
    perk: string;
    /** Rule-based reward pick, used when the AI is unavailable. */
    ruleReward: RewardChoice;
  };
  prevent: { name: string; plans: string[]; covers: CoverId[]; exclude: string[]; saved: SavedAction[] };
  propose: { text: string; covers: CoverId[] };
  claim: { cover: CoverId; description: string; amountHKD: number; limitHKD: number; evidence: string; image?: string };
}

export type Task = keyof Inputs;
export type Output<T extends Task> = z.infer<(typeof outputs)[T]>;
export type Source = "live" | "saved";
export interface AiResult<T extends Task> {
  data: Output<T>;
  source: Source;
}

const hkd = (n: number) => `HK$${n.toLocaleString("en-HK")}`;

const factorReasons = (factors: RiskFactor[]) => Object.fromEntries(factors.map((f) => [f.cover, `${f.factor}.`])) as Record<CoverId, string>;

const REWARD_WHY: Record<RewardChoice, string> = {
  cover: "Extra cover where you're most exposed next month.",
  perk: "A partner perk that fits what you have coming up.",
  points: "Flexible points you can turn into cash coupons.",
};

/** Offline matching of a need to the nearest cover. */
const NEED_KEYWORDS: [RegExp, CoverId][] = [
  [/injur|accident|sport|hik(e|ing)|climb|ski|dive|diving/i, "accident"],
  [/dog|cat|pet|vet/i, "pet"],
  [/hospital|surgery|admit/i, "hospitalCash"],
  [/doctor|clinic|gp|medicine|dental|physio/i, "outpatient"],
  [/home|flat|belonging|burglar|fire|flood|leak|furniture/i, "contents"],
  [/phone|laptop|camera|tablet|screen/i, "device"],
  [/travel|flight|abroad|overseas/i, "travel"],
  [/scam|fraud|hack|phish/i, "scam"],
  [/bike|bicycle/i, "bicycle"],
  [/concert|ticket|show|event|match/i, "event"],
  [/helper|maid/i, "helper"],
  [/rain|typhoon|weather|income/i, "weatherIncome"],
  [/mtr|train|late for work/i, "mtrDisruption"],
];

/** Saved replies: used in demo mode, offline, or whenever the live AI is slow or returns invalid JSON. */
export const fallbacks: { [T in Task]: (input: Inputs[T]) => Output<T> } = {
  followups: ({ candidates, max }) => ({ questions: candidates.slice(0, max) }),
  interpret: ({ answers }) => ({
    answers: Object.fromEntries(
      Object.entries(answers).map(([k, v]) => {
        const value = matchKeywords(k as QuestionKey, v ?? "");
        return [k, value ? { value, confidence: 0.6 } : { value: UNKNOWN, confidence: 0 }];
      }),
    ),
  }),
  match: ({ text: need }) => {
    const cover = NEED_KEYWORDS.find(([re]) => re.test(need))?.[1] ?? null;
    return {
      cover,
      summary: cover ? `Closest cover: ${COVERS[cover].name}.` : "We don't cover this yet. We've noted it so partners can see the demand.",
    };
  },
  onboard: ({ name, profile, factors }) => ({
    message: `Thanks${name ? `, ${name}` : ""}. I've split your ${PLANS[profile.plan].name} plan (${hkd(priceOf(profile.plan))}/month) across the ${factors.length} risks that matter most to you right now. You stay in control: nothing changes without your tap.`,
    reasons: factorReasons(factors),
  }),
  rebalance: ({ trigger, factors }) => ({
    headline: trigger,
    rationale: "Your risks shift next month, so I'd move money to where a loss is now most likely. Same price, better-aimed cover. You decide.",
    reasons: factorReasons(factors),
  }),
  verify: ({ title, ruleReward }) => ({
    pass: true,
    confidence: 0.94,
    reason: `${title} verified from your photo.`,
    reward: ruleReward,
    rewardWhy: REWARD_WHY[ruleReward],
  }),
  prevent: ({ saved, exclude }) => ({
    actions: saved.filter((a) => !exclude.includes(a.title)).map((a) => ({ ...a, screenshot: !!a.screenshot })),
  }),
  propose: ({ text: idea, covers }) => ({
    verifiable: covers.length > 0,
    cover: covers[0] ?? "device",
    title: idea.length > 40 ? `${idea.slice(0, 39)}…` : idea,
    detail: "Take one clear photo that shows you've done it.",
    criteria: `A clear, real photo showing: ${idea}`,
    screenshot: false,
    reason: covers.length ? "We can check this with one photo." : "Add a cover first so this can earn a reward.",
  }),
  claim: ({ cover, amountHKD, limitHKD }) => ({
    finding: cover === "device" ? "Cracked front screen, display still working" : `${COVERS[cover].name} claim with supporting evidence`,
    severity: "moderate",
    estimateHKD: Math.min(amountHKD || 1200, limitHKD),
    decision: "approve",
    reason:
      cover === "device"
        ? "Visible impact crack across the glass with no signs of photo editing. Typical screen replacement cost."
        : "The evidence matches the claim description and the amount is in a typical range.",
  }),
};

/** Keeps every AI reply inside what the app understands, filling any gaps from the saved reply. */
export function normalise<T extends Task>(task: T, input: Inputs[T], data: Output<T>): Output<T> {
  const saved = fallbacks[task](input);

  if (task === "followups") {
    const { candidates, max } = input as Inputs["followups"];
    const keys = new Set(candidates.map((c) => c.key));
    const picked = (data as Output<"followups">).questions.filter((q, i, all) => keys.has(q.key as QuestionKey) && all.findIndex((x) => x.key === q.key) === i);
    return (picked.length ? { questions: picked.slice(0, max) } : saved) as Output<T>;
  }

  if (task === "interpret") {
    const ai = (data as Output<"interpret">).answers;
    const offline = (saved as Output<"interpret">).answers;
    const keys = Object.keys((input as Inputs["interpret"]).answers) as QuestionKey[];
    return { answers: Object.fromEntries(keys.map((k) => [k, ai[k] && isChoice(k, ai[k].value) ? ai[k] : offline[k]])) } as Output<T>;
  }

  if (task === "match") {
    const cover = (data as Output<"match">).cover;
    return { ...data, cover: cover && cover in COVERS ? cover : null } as Output<T>;
  }

  if (task === "prevent") {
    const { covers, exclude } = input as Inputs["prevent"];
    const ai = (data as Output<"prevent">).actions.filter((a) => covers.includes(a.cover as CoverId) && !exclude.includes(a.title)).slice(0, 3);
    return (ai.length ? { actions: ai } : saved) as Output<T>;
  }

  if (task === "propose") {
    const { covers } = input as Inputs["propose"];
    const p = data as Output<"propose">;
    if (!covers.includes(p.cover as CoverId)) return { ...p, verifiable: false, reason: "This doesn't protect any of your current covers, so it can't earn a reward." } as Output<T>;
    return { ...p, reason: p.reason || (p.verifiable ? "We can check this with one photo." : "We can't check this with a photo.") } as Output<T>;
  }

  if ("reasons" in data) {
    const fill = (saved as { reasons: Record<string, string> }).reasons;
    return { ...data, reasons: Object.fromEntries(Object.keys(fill).map((c) => [c, data.reasons[c] || fill[c]])) };
  }

  return data;
}
