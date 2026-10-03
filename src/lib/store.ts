import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { fallbacks, type Output, type Source } from "./ai";
import { COVERS, coverFor, type CoverId } from "./covers";
import { withinHours } from "./hko";
import { TRIGGERS, type Trigger, type TriggerKind } from "./triggers";
import { suggest, type Allocation } from "./optimiser";
import { PERSONAS, type PersonaId } from "./personas";
import { PLANS, priceOf, type PlanId } from "./plans";
import { scoreOf, type PreventionTask } from "./prevention";
import { bonusFrom, LOYALTY, rewardById, totalEarned, voucherCode, type RewardChoice, type RewardId } from "./rewards";
import type { Context, Plans, Profile } from "./profile";

export type Screen = "onboarding" | "home" | "plan" | "prevent" | "claims";
export type Frame = "standalone" | "embed";

export interface Rebalance {
  headline: string;
  rationale: string;
  reasons: Record<string, string>;
  source: Source;
}

export interface Verified {
  taskId: string;
  title: string;
  cover: CoverId;
  perk: RewardId;
  points: number;
  cycle: number;
  reason: string;
  source: Source | "device";
  at: string;
  /** The AI's (or rule's) suggested reward and why; the user's choice once made. */
  recommended: RewardChoice;
  rewardWhy: string;
  reward?: RewardChoice;
}

export interface Payout {
  id: string;
  issuer: string;
  label: string;
  amount: number;
  issueTime: string;
  paidAt: string;
  source: "live" | "simulated";
  /** The user swapped the cash for a partner alternative (e.g. a future-event credit). */
  swapped?: { title: string; valueHKD: number };
}

export interface Claim extends Output<"claim"> {
  id: string;
  at: string;
  payout: number;
  source: Source;
  /** For approved claims: cash, or a partner repair with a loaner phone. Chosen by the user. */
  settlement?: "cash" | "repair";
  /** Sent for human review: by random audit, risk rules or the user's appeal. */
  review?: "random audit" | "appeal";
}

export interface LogEvent {
  at: string;
  persona: PersonaId;
  kind: "plan" | "prevention" | "payout" | "claim" | "onboard" | "reward";
  text: string;
}

export interface Redemption {
  id: string;
  rewardId: RewardId;
  code: string;
  at: string;
  /** Bought with points, or granted directly as the reward for a verified action. */
  via: "points" | "action";
}

export interface LoyaltyAward {
  label: string;
  points: number;
  at: string;
}

interface Toast {
  title: string;
  body: string;
  tone: "payout" | "reward" | "info";
}

interface PersonaState {
  personaId: PersonaId;
  onboarded: boolean;
  profile: Profile;
  cycle: 0 | 1;
  plan: PlanId;
  current: Allocation;
  reasons: Record<string, string>;
  aiMessage: string;
  next: { plan: PlanId; allocation: Allocation } | null;
  rebalance: Rebalance | null;
  verified: Verified[];
  redemptions: Redemption[];
  loyalty: LoyaltyAward[];
  /** Extra cover in force this cycle, earned as prevention rewards last cycle. */
  bonus: Allocation;
  /** AI-written prevention actions for the user's upcoming plans. */
  generated: { actions: PreventionTask[]; source: Source } | null;
  wallet: number;
  payouts: Payout[];
  claims: Claim[];
  seenTriggers: string[];
  screen: Screen;
}

interface State extends PersonaState {
  frame: Frame;
  forceSaved: boolean;
  panelHidden: boolean;
  simulated: { kind: TriggerKind; issueTime: string } | null;
  lastSource: Source | null;
  events: LogEvent[];
  toast: Toast | null;
  mobilePanel: boolean;
  /** Bumped on reset or persona switch so screens remount with fresh local state. */
  epoch: number;

  selectPersona: (id: PersonaId) => void;
  finishOnboarding: (r: { profile: Profile; allocation: Allocation; reasons: Record<string, string>; message: string; source: Source }) => void;
  presetOnboard: () => void;
  setRebalance: (r: Rebalance) => void;
  confirmNext: (plan: PlanId, allocation: Allocation) => void;
  keepCurrent: () => void;
  advanceCycle: () => void;
  redeem: (id: RewardId) => void;
  verifyTask: (task: PreventionTask, result: { reason: string; source: Verified["source"]; recommended: RewardChoice; rewardWhy: string }) => void;
  chooseReward: (taskId: string, choice: RewardChoice) => void;
  setGenerated: (g: State["generated"]) => void;
  settleClaim: (id: string, settlement: "cash" | "repair") => void;
  appealClaim: (id: string) => void;
  swapPayout: (id: string) => void;
  pay: (trigger: Trigger, source: Payout["source"]) => void;
  addClaim: (result: Output<"claim">, source: Source, limit: number) => void;
  setScreen: (s: Screen) => void;
  setFrame: (f: Frame) => void;
  setForceSaved: (v: boolean) => void;
  togglePanel: () => void;
  setMobilePanel: (open: boolean) => void;
  simulate: (kind: TriggerKind | null) => void;
  noteSource: (s: Source) => void;
  dismissToast: () => void;
  reset: () => void;
}

const freshPersona = (id: PersonaId): PersonaState => ({
  personaId: id,
  onboarded: false,
  profile: PERSONAS[id].profile,
  cycle: 0,
  plan: PERSONAS[id].profile.plan,
  current: {},
  reasons: {},
  aiMessage: "",
  next: null,
  rebalance: null,
  verified: [],
  redemptions: [],
  loyalty: [],
  bonus: {},
  generated: null,
  wallet: PERSONAS[id].walletHKD,
  payouts: [],
  claims: [],
  seenTriggers: [],
  screen: "onboarding",
});

const now = () => new Date().toISOString();

/** "Weather income" → "weather income", but keeps acronyms like "MTR" intact. */
const lowerFirst = (text: string) => text.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());

/** Storage that never throws (private windows, blocked site data). */
const safeStorage = createJSONStorage(() => ({
  getItem: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
  removeItem: (k: string) => {
    try {
      localStorage.removeItem(k);
    } catch {}
  },
}));

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const log = (kind: LogEvent["kind"], text: string) =>
        set((s) => ({ events: [{ at: now(), persona: s.personaId, kind, text }, ...s.events].slice(0, 50) }));

      return {
        ...freshPersona("peter"),
        frame: "standalone",
        forceSaved: false,
        panelHidden: false,
        simulated: null,
        lastSource: null,
        events: [],
        toast: null,
        mobilePanel: false,
        epoch: 0,

        selectPersona: (id) => set((s) => ({ ...freshPersona(id), simulated: null, toast: null, epoch: s.epoch + 1 })),

        finishOnboarding: ({ profile, allocation, reasons, message, source }) => {
          set({ onboarded: true, profile, plan: profile.plan, current: allocation, reasons, aiMessage: message, lastSource: source, screen: "home" });
          log("onboard", `${PERSONAS[get().personaId].name} subscribed to ${PLANS[profile.plan].name} (HK$${priceOf(profile.plan)}/month)`);
        },

        presetOnboard: () => {
          const persona = PERSONAS[get().personaId];
          const { allocation, factors } = suggest(persona.profile, persona.current);
          const saved = fallbacks.onboard({ name: persona.name, profile: persona.profile, season: persona.current.season, allocation, factors, notes: [] });
          set({ onboarded: true, plan: persona.profile.plan, current: allocation, reasons: saved.reasons, aiMessage: saved.message });
        },

        setRebalance: (rebalance) => set({ rebalance, lastSource: rebalance.source }),

        confirmNext: (plan, allocation) => {
          set({ next: { plan, allocation }, screen: "home", toast: { title: "Plan confirmed", body: "Your new split starts next cycle, never mid-event.", tone: "info" } });
          log("plan", `${PERSONAS[get().personaId].name} confirmed next month's split`);
        },

        keepCurrent: () => {
          const { plan, current } = get();
          set({ next: { plan, allocation: current }, screen: "home" });
        },

        advanceCycle: () => {
          const s = get();
          if (s.cycle === 1) return;
          const persona = PERSONAS[s.personaId];
          const suggested = suggest(s.profile, nextContextOf(s)!, s.plan);
          const next = s.next ?? { plan: s.plan, allocation: suggested.allocation };
          const noClaims = s.claims.length === 0;
          set({
            cycle: 1,
            bonus: bonusFrom(s.verified, 0),
            loyalty: noClaims ? [{ label: "No-claim month", points: LOYALTY.noClaimMonthPoints, at: now() }, ...s.loyalty] : s.loyalty,
            toast: noClaims
              ? { title: `+${LOYALTY.noClaimMonthPoints} loyalty points`, body: "No claims last month. Thanks for staying safe.", tone: "reward" }
              : null,
            plan: next.plan,
            current: next.allocation,
            reasons:
              s.rebalance?.reasons ??
              fallbacks.rebalance({ name: persona.name, month: "", season: persona.next.season, trigger: "", current: s.current, suggested: next.allocation, factors: suggested.factors }).reasons,
            next: null,
          });
        },

        redeem: (id) => {
          const s = get();
          const reward = rewardById(id);
          if (pointsOf(s) < reward.points) return;
          const cash = reward.kind === "cash" ? reward.valueHKD : 0;
          set({
            redemptions: [{ id: crypto.randomUUID(), rewardId: id, code: voucherCode(), at: now(), via: "points" }, ...s.redemptions],
            wallet: s.wallet + cash,
            toast: {
              title: cash ? `HK$${cash} added to your wallet` : `${reward.title} is ready`,
              body: cash ? "Cash coupon redeemed with your Forecover Points." : `Show the code at ${reward.partner}. Saved under My rewards.`,
              tone: "reward",
            },
          });
          log("reward", `Redeemed ${reward.title} (${reward.points} pts)`);
        },

        verifyTask: (task, { reason, source, recommended, rewardWhy }) => {
          const entry: Verified = {
            taskId: task.id,
            title: task.title,
            cover: task.cover,
            perk: task.perk,
            points: task.points,
            cycle: get().cycle,
            reason,
            source,
            at: now(),
            recommended,
            rewardWhy,
          };
          set((s) => ({ verified: [...s.verified, entry], lastSource: source === "device" ? s.lastSource : source }));
          log("prevention", `Verified prevention action: ${task.title}`);
        },

        chooseReward: (taskId, choice) => {
          const s = get();
          const v = s.verified.find((x) => x.taskId === taskId && x.cycle === s.cycle);
          if (!v || v.reward) return;
          const perk = rewardById(v.perk);
          set({
            verified: s.verified.map((x) => (x === v ? { ...x, reward: choice } : x)),
            redemptions:
              choice === "perk" ? [{ id: crypto.randomUUID(), rewardId: perk.id, code: voucherCode(), at: now(), via: "action" }, ...s.redemptions] : s.redemptions,
            toast: {
              title: choice === "cover" ? `Extra ${lowerFirst(COVERS[v.cover].name)} cover next month` : choice === "perk" ? `${perk.title} is yours` : `+${v.points} points banked`,
              body: choice === "perk" ? `From ${perk.partner}. Saved under My rewards.` : choice === "cover" ? "Added automatically from your next cycle." : "Redeem them for cash coupons and vouchers.",
              tone: "reward",
            },
          });
          log("reward", `Reward chosen for ${v.title}: ${choice === "perk" ? perk.title : choice}`);
        },

        setGenerated: (generated) => set({ generated }),

        pay: (trigger, source) => {
          const s = get();
          const id = `${trigger.code}@${trigger.issueTime}`;
          if (!s.onboarded || s.seenTriggers.includes(id)) return;
          set({ seenTriggers: [...s.seenTriggers, id] });

          const persona = PERSONAS[s.personaId];
          const { cover, issuer, share, inHours, because } = TRIGGERS[trigger.kind];
          const premium = (s.current[cover] ?? 0) + (s.current[cover] ? (s.bonus[cover] ?? 0) : 0);
          if (premium <= 0) {
            set({ toast: { title: trigger.label, body: `No ${lowerFirst(COVERS[cover].name)} cover on your plan this month.`, tone: "info" } });
            return;
          }
          if (inHours && !withinHours(trigger.issueTime, persona.workingHours)) {
            set({ toast: { title: trigger.label, body: "Outside your declared working hours, so no payout this time.", tone: "info" } });
            return;
          }

          const amount = Math.round(coverFor(cover, premium, contextOf(s).season) * share);
          // Simulated signals may be stamped earlier in the day; keep their timeline realistic.
          const paidAt = source === "simulated" ? new Date(Date.parse(trigger.issueTime) + 2000).toISOString() : now();
          const payout: Payout = { id, issuer, label: trigger.label, amount, issueTime: trigger.issueTime, paidAt, source };
          set({
            payouts: [payout, ...s.payouts],
            wallet: s.wallet + amount,
            toast: { title: `HK$${amount} paid to your wallet`, body: `${trigger.label}. ${because[0].toUpperCase()}${because.slice(1)}. No claim form needed.`, tone: "payout" },
          });
          log("payout", `Automatic payout HK$${amount} (${trigger.label})`);
        },

        addClaim: (result, source, limit) => {
          const payout = result.decision === "approve" ? Math.min(result.estimateHKD, limit) : 0;
          const id = crypto.randomUUID();
          // A random sample of automated approvals is re-checked by a person (1 in 20 in production).
          const audited = payout > 0 && parseInt(id.slice(0, 2), 16) < 13;
          const claim: Claim = { ...result, id, at: now(), payout, source, review: audited ? "random audit" : undefined };
          set((s) => ({ claims: [claim, ...s.claims], lastSource: source }));
          log("claim", payout ? `Device claim approved: HK$${payout}${audited ? " (random audit)" : ""}` : "Device claim referred to a human handler");
        },

        settleClaim: (id, settlement) => {
          const s = get();
          const claim = s.claims.find((c) => c.id === id);
          if (!claim || claim.settlement || !claim.payout) return;
          set({
            claims: s.claims.map((c) => (c.id === id ? { ...c, settlement } : c)),
            wallet: s.wallet + (settlement === "cash" ? claim.payout : 0),
            toast:
              settlement === "cash"
                ? { title: `HK$${claim.payout} paid to your wallet`, body: "Device claim settled in cash.", tone: "payout" }
                : { title: "Repair booked at FixIt", body: "Free repair, no excess, and a loaner phone while you wait.", tone: "payout" },
          });
          log("claim", settlement === "cash" ? `Claim settled in cash: HK$${claim.payout}` : "Claim settled by partner repair with a loaner phone");
        },

        appealClaim: (id) => {
          set((s) => ({
            claims: s.claims.map((c) => (c.id === id ? { ...c, review: "appeal" } : c)),
            toast: { title: "Sent to a claims handler", body: "A person will review your claim within one working day.", tone: "info" },
          }));
          log("claim", "Customer asked for a human review");
        },

        swapPayout: (id) => {
          const s = get();
          const payout = s.payouts.find((p) => p.id === id);
          if (!payout || payout.swapped) return;
          const credit = { title: "Future concert credit", valueHKD: Math.round(payout.amount * 1.6) };
          set({
            payouts: s.payouts.map((p) => (p.id === id ? { ...p, swapped: credit } : p)),
            wallet: s.wallet - payout.amount,
            toast: { title: `HK$${credit.valueHKD} concert credit added`, body: "Swapped from your cash payout. Use it on StageLine Tickets.", tone: "reward" },
          });
          log("reward", `Payout swapped for a HK$${credit.valueHKD} event credit`);
        },

        setScreen: (screen) => set({ screen }),
        setFrame: (frame) => set({ frame }),
        setForceSaved: (forceSaved) => set({ forceSaved }),
        togglePanel: () => set((s) => ({ panelHidden: !s.panelHidden })),
        setMobilePanel: (mobilePanel) => set({ mobilePanel }),
        simulate: (kind) => set({ simulated: kind ? { kind, issueTime: simulatedIssueTime(get().personaId) } : null }),
        noteSource: (lastSource) => set({ lastSource }),
        dismissToast: () => set({ toast: null }),
        reset: () =>
          set((s) => ({ ...freshPersona(s.personaId), frame: "standalone", simulated: null, toast: null, lastSource: null, epoch: s.epoch + 1 })),
      };
    },
    {
      name: "forecover-demo",
      version: 6,
      // Older saved demos used different persona ids; start fresh rather than migrate.
      migrate: () => ({}) as State,
      storage: safeStorage,
      skipHydration: true,
      partialize: ({ toast, mobilePanel, ...rest }) => rest,
    },
  ),
);

/** Simulated signals are stamped inside working hours so the demo works at any time of day. */
function simulatedIssueTime(id: PersonaId) {
  const date = new Date();
  if (withinHours(date.toISOString(), PERSONAS[id].workingHours)) return date.toISOString();
  const today = date.toLocaleDateString("en-CA", { timeZone: "Asia/Hong_Kong" });
  return new Date(`${today}T14:05:00+08:00`).toISOString();
}

/* Derived values */

export const personaOf = (s: State) => PERSONAS[s.personaId];

/**
 * Combines the user's own answer with the persona's story: a trip booked next month
 * upgrades any travel or event plans, and a booked event carries over into that trip.
 */
const withPlans = (ctx: Context, own: Plans): Context =>
  own !== "none" && ctx.plans === "tripBooked"
    ? { ...ctx, plans: "tripBooked", event: own === "eventBooked" || ctx.event }
    : { ...ctx, plans: own, event: own === "eventBooked" };

export const contextOf = (s: State): Context => withPlans(s.cycle === 0 ? personaOf(s).current : personaOf(s).next, s.profile.plans);

export const nextContextOf = (s: State): Context | null => (s.cycle === 0 ? withPlans(personaOf(s).next, s.profile.plans) : null);

export const scoreOfState = (s: State) => scoreOf(personaOf(s).baseScore, s.verified);

export const doneThisCycle = (s: State) => s.verified.filter((v) => v.cycle === s.cycle).map((v) => v.taskId);

/** Points balance: starting points, capped prevention earnings and loyalty awards, minus points spent. */
export const pointsOf = (s: {
  personaId: PersonaId;
  verified: Pick<Verified, "cycle" | "points" | "reward">[];
  redemptions: Pick<Redemption, "rewardId" | "via">[];
  loyalty?: Pick<LoyaltyAward, "points">[];
}) =>
  PERSONAS[s.personaId].startPoints +
  totalEarned(s.verified) +
  (s.loyalty ?? []).reduce((sum, l) => sum + l.points, 0) -
  s.redemptions.filter((r) => r.via === "points").reduce((sum, r) => sum + rewardById(r.rewardId).points, 0);

/** Extra cover earned this cycle that will apply next cycle. */
export const pendingBonus = (s: State) => bonusFrom(s.verified, s.cycle);
