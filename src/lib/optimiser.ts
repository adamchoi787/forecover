import { COVERS, leverageOf, type CoverId } from "./covers";
import { PLANS, type PlanId } from "./plans";
import type { Context, Profile } from "./profile";

export type Allocation = Partial<Record<CoverId, number>>;

export interface RiskFactor {
  cover: CoverId;
  weight: number;
  factor: string;
  /** A premium set by what's insured (e.g. a ticket's price), not by the split. */
  fixedHKD?: number;
}

/** Ticket value assumed until the e-ticket scan reads the real one. */
export const DEFAULT_TICKET_HKD = 1000;

export const STEP_HKD = 5;
export const MIN_COVER_HKD = 10;

/**
 * Risk profiler: turns the user's profile and the cycle's context into a relative
 * weight per cover (likelihood x impact), highest first. Protected attributes are never inputs.
 */
export function riskFactors(profile: Profile, ctx: Context): RiskFactor[] {
  const typhoon = ctx.season === "typhoon";
  const factors: RiskFactor[] = [];

  if (profile.job === "rider" || profile.job === "freelancer") {
    factors.push(
      typhoon
        ? { cover: "weatherIncome", weight: 14, factor: "Typhoon season: Signal 8 and Black Rain days become far more likely" }
        : { cover: "weatherIncome", weight: 3, factor: "Dry season: a signal day is unlikely but still costs a full day's pay" },
    );
  }

  const device = { workPhone: 7, phoneLaptop: 8, phone: 5 }[profile.devices];
  factors.push({
    cover: "device",
    weight: device,
    factor: profile.devices === "workPhone" ? "Your phone is your work tool" : "Your devices are costly to repair",
  });

  const accident = { scooter: [6, 7], bicycle: [5, 6], car: [3, 3], transit: [1, 1] }[profile.commute][typhoon ? 1 : 0];
  factors.push({
    cover: "accident",
    weight: accident,
    factor: typhoon && accident > 1 ? "Wet roads raise accident risk on two wheels" : "Daily time on the road",
  });

  const plans = ctx.plans;
  if (plans === "travelOften" || plans === "tripBooked") {
    const booked = plans === "tripBooked";
    factors.push(
      { cover: "travel", weight: booked ? 5 : 2, factor: booked ? "Trip booked for next month" : "You travel often" },
      { cover: "flightDelay", weight: booked ? 3 : 2, factor: booked ? "A flight to catch next month" : "Frequent flights" },
    );
  }

  if (plans === "eventBooked" || ctx.event) {
    const fixedHKD = Math.ceil(DEFAULT_TICKET_HKD / leverageOf("event", ctx.season) / STEP_HKD) * STEP_HKD;
    factors.push({ cover: "event", weight: 4, factor: "A concert or event you've already paid for is coming up", fixedHKD });
  }

  if (profile.home === "helper") {
    factors.push({ cover: "helper", weight: 9, factor: "Employees' compensation for your helper is required by law" });
  }

  if (profile.commute === "bicycle") {
    factors.push({ cover: "bicycle", weight: 6, factor: "Bikes parked in public are a common theft target" });
  }

  if (profile.commute === "transit" && plans !== "tripBooked") {
    factors.push({ cover: "mtrDisruption", weight: 2.5, factor: "A major MTR delay can make you late for work" });
  }

  factors.push({ cover: "scam", weight: 2, factor: "Phone scams and e-wallet fraud are on the rise in Hong Kong" });

  return factors.sort((a, b) => b.weight - a.weight);
}

/**
 * Bundle optimiser: splits the budget across covers in proportion to risk weight,
 * in HK$5 steps with a per-cover minimum (HK$10, more for statutory helper cover).
 * Deterministic: same inputs, same split. The optimiser sets every number; the AI only explains them.
 */
export function allocate(budget: number, ranked: RiskFactor[], maxCovers = ranked.length): Allocation {
  const floor = (f: RiskFactor) => f.fixedHKD ?? minHKD(f.cover);

  // Take covers in rank order, skipping any whose minimum (or fixed premium) no longer fits.
  let room = budget;
  const chosen: RiskFactor[] = [];
  for (const f of ranked) {
    if (chosen.length === maxCovers) break;
    if (floor(f) > room) continue;
    chosen.push(f);
    room -= floor(f);
  }

  // Fixed premiums come off the top; the rest is split by risk weight.
  const fixed = chosen.filter((f) => f.fixedHKD !== undefined);
  const factors = chosen.filter((f) => f.fixedHKD === undefined);
  const fixedTotal = fixed.reduce((sum, f) => sum + f.fixedHKD!, 0);
  const fixedPart = Object.fromEntries(fixed.map((f) => [f.cover, f.fixedHKD]));
  if (!factors.length) return fixedPart;

  const units = Math.floor((budget - fixedTotal) / STEP_HKD);
  const minUnits = factors.map((f) => minHKD(f.cover) / STEP_HKD);
  const totalWeight = factors.reduce((sum, f) => sum + f.weight, 0);
  const ideal = factors.map((f) => (units * f.weight) / totalWeight);
  const given = ideal.map((x, i) => Math.max(minUnits[i], Math.floor(x)));

  const sum = () => given.reduce((a, b) => a + b, 0);
  const pick = (score: (i: number) => number, eligible: (i: number) => boolean) =>
    given.reduce((best, _, i) => (eligible(i) && (best < 0 || score(i) > score(best)) ? i : best), -1);

  while (sum() < units) given[pick((i) => ideal[i] - given[i], () => true)]++;
  while (sum() > units) {
    const i = pick((i) => given[i] - ideal[i], (i) => given[i] > minUnits[i]);
    if (i < 0) break;
    given[i]--;
  }

  return Object.fromEntries(chosen.map((f) => [f.cover, fixedPart[f.cover] ?? given[factors.indexOf(f)] * STEP_HKD]));
}

/** Smallest monthly premium a cover can be sold at. */
export const minHKD = (id: CoverId) => Math.max(MIN_COVER_HKD, COVERS[id].minHKD ?? 0);

/** The plan sets the price and how many covers it spreads across; risk decides which and how much. */
export const suggest = (profile: Profile, ctx: Context, planId: PlanId = profile.plan) => {
  const plan = PLANS[planId];
  const ranked = riskFactors(profile, ctx);
  const allocation = allocate(plan.monthlyHKD, ranked, plan.covers);
  return { factors: ranked.filter((f) => f.cover in allocation), allocation };
};

export const totalOf = (a: Allocation) => Object.values(a).reduce((sum, v) => sum + (v ?? 0), 0);

export const coversIn = (...allocations: Allocation[]) =>
  [...new Set(allocations.flatMap((a) => Object.keys(a) as CoverId[]))];
