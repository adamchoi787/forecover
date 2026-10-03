import { cycleStart, daysBetween, formatRange, inCycle, monthName, seasonOf } from "./calendar";
import type { CoverId } from "./covers";
import type { Season } from "./profile";
import { activePlans, PLAN_KINDS, type UserPlan } from "./userPlans";

/** What the risk profiler knows about one billing cycle. */
export interface Context {
  cycle: number;
  month: string;
  /** First day of the cycle, yyyy-mm-dd. */
  date: string;
  season: Season;
  /** Plans not cancelled and not over by the start of the cycle. */
  plans: UserPlan[];
  /** Covers already held, so ongoing cover isn't dropped by the 14-day rule. */
  held: CoverId[];
}

export const contextFor = (cycle: number, plans: UserPlan[], held: CoverId[] = []): Context => {
  const date = cycleStart(cycle);
  return { cycle, month: monthName(cycle), date, season: seasonOf(cycle), plans: activePlans(plans, date), held };
};

/** Event cover must be bought at least this many days before the event. */
export const EVENT_LEAD_DAYS = 14;

/** Plans starting in this cycle. */
export const plansThisCycle = (ctx: Context) => ctx.plans.filter((p) => inCycle(p.start, ctx.cycle));

/** Events that event cover can protect in this cycle: still ahead, and either far enough away or already covered. */
export const coverableEvents = (ctx: Context) =>
  ctx.plans.filter((p) => p.kind === "event" && p.start >= ctx.date && (daysBetween(ctx.date, p.start) >= EVENT_LEAD_DAYS || ctx.held.includes("event")));

/** One-line reason the next cycle differs from this one, for the rebalance card. */
export function describeChange(now: Context, next: Context): string {
  const reasons: string[] = [];
  if (now.season !== next.season) reasons.push(next.season === "typhoon" ? `Typhoon season starts in ${next.month}` : `Typhoon season ends in ${next.month}`);
  for (const p of plansThisCycle(next)) reasons.push(`${p.title}, ${formatRange(p.start, p.end)}`);
  return reasons.length ? reasons.join(" · ") : `No big changes in ${next.month}`;
}

/** Plan kinds' covers relevant this cycle, for display. */
export const planCovers = (p: UserPlan): CoverId[] => (p.kind === "other" ? (p.cover ? [p.cover] : []) : PLAN_KINDS[p.kind].covers);

/**
 * Anti-gaming rules, enforced in the editor: covers that can't be added or increased right now, and why.
 * The amount already held is never reduced by a lock.
 */
export function coverLocks(ctx: Context, cycloneSignal: boolean): Partial<Record<CoverId, string>> {
  const locks: Partial<Record<CoverId, string>> = {};
  if (cycloneSignal) locks.weatherIncome = "Can't add or increase weather cover while a cyclone signal is in force.";
  const tooClose = ctx.plans.find(
    (p) => p.kind === "event" && p.start >= ctx.date && daysBetween(ctx.date, p.start) < EVENT_LEAD_DAYS && !ctx.held.includes("event"),
  );
  if (tooClose) locks.event = `Event cover needs ${EVENT_LEAD_DAYS} days' notice, and ${tooClose.title} is too close.`;
  return locks;
}
