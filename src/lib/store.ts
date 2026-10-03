import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { fallbacks, type Output, type Source } from "./ai";
import { addDays, cycleStart } from "./calendar";
import type { PreCheck } from "./claims";
import { contextFor, describeChange, type Context } from "./context";
import { COVERS, coverFor, type CoverId } from "./covers";
import { hktDay, withinHours } from "./hko";
import { suggest, type Allocation } from "./optimiser";
import { PERSONAS, type PersonaId } from "./personas";
import { PLANS, priceOf, type PlanId } from "./plans";
import { scoreOf, type PreventionTask } from "./prevention";
import { workingHours, type Profile } from "./profile";
import { bonusFrom, LOYALTY, rewardById, totalEarned, voucherCode, type RewardChoice, type RewardId } from "./rewards";
import { MONTHLY_PAYOUT_CAP, TRIGGERS, type Trigger, type TriggerKind } from "./triggers";
import type { UserPlan } from "./userPlans";

export type Screen = "onboarding" | "home" | "plan" | "prevent" | "claims";
export type Frame = "standalone" | "embed";
export type IdOutcome = "pass" | "blurry" | "expired" | "mismatch";

export interface Rebalance {
  cycle: number;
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
  cover: CoverId;
  /** Hong Kong calendar day of the trigger, for the once-per-day rule. */
  day: string;
  cycle: number;
  issuer: string;
  label: string;
  amount: number;
  issueTime: string;
  paidAt: string;
  source: "live" | "simulated";
  /** Later triggers on the same day that didn't pay again (e.g. signal changed direction). */
  notes: string[];
  /** The user swapped the cash for a partner alternative (e.g. a future-event credit). */
  swapped?: { title: string; valueHKD: number };
}

export interface Claim extends Output<"claim"> {
  id: string;
  cover: CoverId;
  cycle: number;
  at: string;
  incidentDate: string;
  description: string;
  amountHKD: number;
  payout: number;
  source: Source | "rules";
  /** Why the rules capped or referred it, shown to the user. */
  note?: string;
  /** For approved claims: cash, or a partner alternative where offered. Chosen by the user. */
  settlement?: "cash" | "partner";
  /** Sent for human review: by random audit, the rules or the user's appeal. */
  review?: "random audit" | "rules" | "appeal";
}

export interface LogEvent {
  at: string;
  persona: PersonaId;
  kind: "plan" | "prevention" | "payout" | "claim" | "onboard" | "reward" | "demand";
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

/** A need the user described in their own words; unmatched ones show partners the demand. */
export interface NeedRequest {
  text: string;
  cover: CoverId | null;
  summary: string;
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
  plans: UserPlan[];
  cycle: number;
  plan: PlanId;
  current: Allocation;
  /** When each cover started, for waiting periods and claim checks. */
  coverStart: Partial<Record<CoverId, string>>;
  reasons: Record<string, string>;
  aiMessage: string;
  next: { plan: PlanId; allocation: Allocation } | null;
  rebalance: Rebalance | null;
  verified: Verified[];
  redemptions: Redemption[];
  loyalty: LoyaltyAward[];
  /** Extra cover in force this cycle, earned as prevention rewards last cycle. */
  bonus: Allocation;
  /** Prevention actions written for this cycle: AI-generated or proposed by the user. */
  generated: { cycle: number; actions: PreventionTask[]; source: Source } | null;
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
  simulated: { kind: TriggerKind | "signal1"; issueTime: string } | null;
  lastSource: Source | null;
  events: LogEvent[];
  requests: NeedRequest[];
  idOutcome: IdOutcome;
  toast: Toast | null;
  mobilePanel: boolean;
  /** Bumped on reset or persona switch so screens remount with fresh local state. */
  epoch: number;

  selectPersona: (id: PersonaId) => void;
  finishOnboarding: (r: { profile: Profile; plans: UserPlan[]; allocation: Allocation; reasons: Record<string, string>; message: string; source: Source }) => void;
  presetOnboard: () => void;
  setRebalance: (r: Rebalance) => void;
  confirmNext: (plan: PlanId, allocation: Allocation) => void;
  keepCurrent: () => void;
  advanceCycle: () => void;
  addPlan: (p: UserPlan) => void;
  updatePlan: (id: string, patch: Partial<UserPlan>) => void;
  cancelPlan: (id: string) => void;
  redeem: (id: RewardId) => void;
  verifyTask: (task: PreventionTask, result: { reason: string; source: Verified["source"]; recommended: RewardChoice; rewardWhy: string }) => void;
  chooseReward: (taskId: string, choice: RewardChoice) => void;
  setGenerated: (g: State["generated"]) => void;
  addActions: (actions: PreventionTask[], source: Source) => void;
  pay: (trigger: Trigger, source: Payout["source"]) => void;
  addClaim: (c: { cover: CoverId; description: string; amountHKD: number; incidentDate: string; limit: number; check: PreCheck }, result: Output<"claim"> | null, source: Source) => void;
  settleClaim: (id: string, settlement: "cash" | "partner") => void;
  appealClaim: (id: string) => void;
  swapPayout: (id: string) => void;
  recordNeed: (r: Omit<NeedRequest, "at">) => void;
  setIdOutcome: (o: IdOutcome) => void;
  setScreen: (s: Screen) => void;
  setFrame: (f: Frame) => void;
  setForceSaved: (v: boolean) => void;
  togglePanel: () => void;
  setMobilePanel: (open: boolean) => void;
  simulate: (kind: TriggerKind | "signal1" | null) => void;
  noteSource: (s: Source) => void;
  dismissToast: () => void;
  reset: () => void;
}

/** Start date used for covers held before the demo begins (existing members). */
const MEMBER_SINCE = "2027-01-01";

/** The demo's "today" within a cycle: the 10th of the month. */
export const todayOf = (cycle: number) => addDays(cycleStart(cycle), 9);

const freshPersona = (id: PersonaId): PersonaState => ({
  personaId: id,
  onboarded: false,
  profile: PERSONAS[id].profile,
  plans: PERSONAS[id].plans,
  cycle: 0,
  plan: PERSONAS[id].profile.plan,
  current: {},
  coverStart: {},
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

const startsFor = (allocation: Allocation, previous: Partial<Record<CoverId, string>>, start: string) =>
  Object.fromEntries((Object.keys(allocation) as CoverId[]).map((c) => [c, previous[c] ?? start])) as Partial<Record<CoverId, string>>;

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

      /** Plans changed, so next month's suggestion and this cycle's prevention ideas are stale. */
      const plansChanged = (plans: UserPlan[]) => set({ plans, rebalance: null, generated: null });

      return {
        ...freshPersona("peter"),
        frame: "standalone",
        forceSaved: false,
        panelHidden: false,
        simulated: null,
        lastSource: null,
        events: [],
        requests: [],
        idOutcome: "pass",
        toast: null,
        mobilePanel: false,
        epoch: 0,

        selectPersona: (id) => set((s) => ({ ...freshPersona(id), simulated: null, toast: null, epoch: s.epoch + 1 })),

        finishOnboarding: ({ profile, plans, allocation, reasons, message, source }) => {
          const persona = PERSONAS[get().personaId];
          set({
            onboarded: true,
            profile,
            plans,
            plan: profile.plan,
            current: allocation,
            coverStart: startsFor(allocation, {}, todayOf(0)),
            reasons,
            aiMessage: message,
            lastSource: source,
            screen: "home",
          });
          log("onboard", `${persona.name} subscribed to ${PLANS[profile.plan].name} (HK$${priceOf(profile.plan)}/month)`);
        },

        presetOnboard: () => {
          const persona = PERSONAS[get().personaId];
          const ctx = contextFor(0, persona.plans);
          const { allocation, factors } = suggest(persona.profile, ctx);
          const saved = fallbacks.onboard({ name: persona.name, profile: persona.profile, season: ctx.season, allocation, factors, notes: [] });
          set({
            onboarded: true,
            profile: persona.profile,
            plans: persona.plans,
            plan: persona.profile.plan,
            current: allocation,
            coverStart: startsFor(allocation, {}, MEMBER_SINCE),
            reasons: saved.reasons,
            aiMessage: saved.message,
          });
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
          const persona = PERSONAS[s.personaId];
          const nowCtx = contextOf(s);
          const nextCtx = nextContextOf(s);
          const suggested = suggest(s.profile, nextCtx, s.plan);
          const next = s.next ?? { plan: s.plan, allocation: suggested.allocation };
          const noClaims = !s.claims.some((c) => c.cycle === s.cycle);
          set({
            cycle: s.cycle + 1,
            plan: next.plan,
            current: next.allocation,
            coverStart: startsFor(next.allocation, s.coverStart, nextCtx.date),
            reasons:
              s.rebalance?.cycle === s.cycle
                ? s.rebalance.reasons
                : fallbacks.rebalance({
                    name: persona.name,
                    month: nextCtx.month,
                    season: nextCtx.season,
                    trigger: describeChange(nowCtx, nextCtx),
                    current: s.current,
                    suggested: next.allocation,
                    factors: suggested.factors,
                  }).reasons,
            next: null,
            rebalance: null,
            generated: null,
            bonus: bonusFrom(s.verified, s.cycle),
            loyalty: noClaims ? [{ label: "No-claim month", points: LOYALTY.noClaimMonthPoints, at: now() }, ...s.loyalty] : s.loyalty,
            toast: noClaims ? { title: `+${LOYALTY.noClaimMonthPoints} loyalty points`, body: "No claims last month. Thanks for staying safe.", tone: "reward" } : null,
          });
          log("plan", `${persona.name} started ${nextCtx.month}`);
        },

        addPlan: (p) => {
          plansChanged([...get().plans, p]);
          set({ toast: { title: "Plan added", body: "Forecover will line up protection, prevention and rewards for it.", tone: "info" } });
          log("plan", `Added a plan: ${p.title}`);
        },

        updatePlan: (id, patch) => plansChanged(get().plans.map((p) => (p.id === id ? { ...p, ...patch } : p))),

        cancelPlan: (id) => {
          const s = get();
          const plan = s.plans.find((p) => p.id === id);
          if (!plan) return;
          plansChanged(s.plans.map((p) => (p.id === id ? { ...p, cancelled: true } : p)));
          set({
            toast: {
              title: `${plan.title} cancelled`,
              body: "Cover already in force stays until the end of this cycle. Next month's suggestion is updated.",
              tone: "info",
            },
          });
          log("plan", `Cancelled a plan: ${plan.title}`);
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

        addActions: (actions, source) =>
          set((s) => ({
            generated: { cycle: s.cycle, source, actions: [...(s.generated?.cycle === s.cycle ? s.generated.actions : []), ...actions] },
          })),

        pay: (trigger, source) => {
          const s = get();
          const id = `${trigger.code}@${trigger.issueTime}`;
          if (!s.onboarded || s.seenTriggers.includes(id)) return;
          set({ seenTriggers: [...s.seenTriggers, id] });
          const info = (body: string) => set({ toast: { title: trigger.label, body, tone: "info" } });

          const { cover, issuer, share, inHours, because } = TRIGGERS[trigger.kind];
          const premium = (s.current[cover] ?? 0) + (s.current[cover] ? (s.bonus[cover] ?? 0) : 0);
          if (premium <= 0) return info(`No ${lowerFirst(COVERS[cover].name)} cover on your plan this month.`);
          if (inHours && !withinHours(trigger.issueTime, workingHours(s.profile.answers))) {
            return info("Outside your declared working hours, so no payout this time.");
          }
          const lines = s.profile.answers.mtrLines ?? [];
          if (trigger.line && lines.length && !lines.includes("unknown") && !lines.includes(trigger.line)) {
            return info(`Not one of your lines (${lines.join(", ")}), so no payout.`);
          }

          // One payout per cover per day: a signal changing direction, upgrading, or a second warning doesn't pay twice.
          const day = hktDay(trigger.issueTime);
          const sameDay = s.payouts.find((p) => p.cover === cover && p.day === day);
          if (sameDay) {
            set({ payouts: s.payouts.map((p) => (p === sameDay ? { ...p, notes: [...p.notes, `${trigger.label}: already paid today`] } : p)) });
            return info("Already paid today for this cover. One payout per day, however the warning changes.");
          }
          if (s.payouts.filter((p) => p.cover === cover && p.cycle === s.cycle).length >= MONTHLY_PAYOUT_CAP) {
            return info(`Monthly limit of ${MONTHLY_PAYOUT_CAP} automatic payouts reached for this cover.`);
          }

          const amount = Math.round(coverFor(cover, premium, contextOf(s).season) * share);
          // Simulated signals may be stamped earlier in the day; keep their timeline realistic.
          const paidAt = source === "simulated" ? new Date(Date.parse(trigger.issueTime) + 2000).toISOString() : now();
          const payout: Payout = { id, cover, day, cycle: s.cycle, issuer, label: trigger.label, amount, issueTime: trigger.issueTime, paidAt, source, notes: [] };
          set({
            payouts: [payout, ...s.payouts],
            wallet: s.wallet + amount,
            toast: { title: `HK$${amount} paid to your wallet`, body: `${trigger.label}. ${because[0].toUpperCase()}${because.slice(1)}. No claim form needed.`, tone: "payout" },
          });
          log("payout", `Automatic payout HK$${amount} (${trigger.label})`);
        },

        addClaim: ({ cover, description, amountHKD, incidentDate, limit, check }, result, source) => {
          const id = crypto.randomUUID();
          const referred = !!check.refer || result?.decision !== "approve";
          const payout = referred || !result ? 0 : Math.min(result.estimateHKD, check.capped ?? limit);
          // A random sample of automated approvals is re-checked by a person (1 in 20 in production).
          const audited = payout > 0 && parseInt(id.slice(0, 2), 16) < 13;
          const claim: Claim = {
            finding: result?.finding ?? "Sent to a claims handler",
            severity: result?.severity ?? "none",
            estimateHKD: result?.estimateHKD ?? 0,
            decision: referred ? "refer_to_human" : "approve",
            reason: check.refer ?? result?.reason ?? "",
            id,
            cover,
            cycle: get().cycle,
            at: now(),
            incidentDate,
            description,
            amountHKD,
            payout,
            source: check.refer ? "rules" : source,
            note: check.capped
              ? `Claimed HK$${amountHKD.toLocaleString("en-HK")}, above your HK$${limit.toLocaleString("en-HK")} limit, so we pay up to the limit.`
              : undefined,
            review: check.refer ? "rules" : audited ? "random audit" : undefined,
          };
          set((s) => ({ claims: [claim, ...s.claims], lastSource: source }));
          log("claim", payout ? `${COVERS[cover].name} claim approved: HK$${payout}` : `${COVERS[cover].name} claim referred to a human handler`);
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
                ? { title: `HK$${claim.payout} paid to your wallet`, body: "Claim settled in cash.", tone: "payout" }
                : { title: "Partner fulfilment arranged", body: "No excess, and nothing out of pocket.", tone: "payout" },
          });
          log("claim", settlement === "cash" ? `Claim settled in cash: HK$${claim.payout}` : "Claim settled by a partner alternative");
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

        recordNeed: (r) => {
          set((s) => ({ requests: [{ ...r, at: now() }, ...s.requests].slice(0, 50) }));
          log("demand", r.cover ? `Need "${r.text}" matched to ${COVERS[r.cover].name}` : `Unmet need: "${r.text}"`);
        },

        setIdOutcome: (idOutcome) => set({ idOutcome }),
        setScreen: (screen) => set({ screen }),
        setFrame: (frame) => set({ frame }),
        setForceSaved: (forceSaved) => set({ forceSaved }),
        togglePanel: () => set((s) => ({ panelHidden: !s.panelHidden })),
        setMobilePanel: (mobilePanel) => set({ mobilePanel }),
        simulate: (kind) => set((s) => ({ simulated: kind ? { kind, issueTime: simulatedIssueTime(workingHours(s.profile.answers)) } : null })),
        noteSource: (lastSource) => set({ lastSource }),
        dismissToast: () => set({ toast: null }),
        reset: () =>
          set((s) => ({ ...freshPersona(s.personaId), frame: "standalone", simulated: null, toast: null, lastSource: null, epoch: s.epoch + 1 })),
      };
    },
    {
      name: "forecover-demo",
      version: 7,
      // Older saved demos used a different shape; start fresh rather than migrate.
      migrate: () => ({}) as State,
      storage: safeStorage,
      skipHydration: true,
      partialize: ({ toast, mobilePanel, ...rest }) => rest,
    },
  ),
);

/** Simulated signals are stamped inside working hours so the demo works at any time of day. */
function simulatedIssueTime(hours: [number, number]) {
  const date = new Date();
  if (withinHours(date.toISOString(), hours)) return date.toISOString();
  const today = date.toLocaleDateString("en-CA", { timeZone: "Asia/Hong_Kong" });
  const hour = String((hours[0] + 1) % 24).padStart(2, "0");
  return new Date(`${today}T${hour}:05:00+08:00`).toISOString();
}

/* Derived values */

export const personaOf = (s: State) => PERSONAS[s.personaId];

const held = (a: Allocation) => Object.keys(a) as CoverId[];

export const contextOf = (s: State): Context => contextFor(s.cycle, s.plans, held(s.current));

export const nextContextOf = (s: State): Context => contextFor(s.cycle + 1, s.plans, held(s.next?.allocation ?? s.current));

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
