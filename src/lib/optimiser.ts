import { COVERS, leverageOf, type CoverId } from "./covers";
import { PLANS, type PlanId } from "./plans";
import { coverableEvents, plansThisCycle, type Context } from "./context";
import { has, UNKNOWN, type Profile } from "./profile";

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
 * Risk profiler: turns the user's answers, plans and the cycle's context into a relative
 * weight per cover (likelihood x impact), highest first. Unanswered or "not sure" answers
 * stay neutral rather than guessed. Protected attributes are never inputs.
 */
export function riskFactors(profile: Profile, ctx: Context): RiskFactor[] {
  const a = profile.answers;
  const typhoon = ctx.season === "typhoon";
  const now = plansThisCycle(ctx);
  const tripNow = now.some((p) => p.kind === "trip");
  const factors: RiskFactor[] = [];
  const add = (cover: CoverId, weight: number, factor: string, fixedHKD?: number) => factors.push({ cover, weight, factor, fixedHKD });

  const weatherExposed = has(a, "job", "rider", "freelancer") || has(a, "weatherStops", "yes");
  if (weatherExposed || has(a, "weatherStops", "partly")) {
    add(
      "weatherIncome",
      typhoon ? (weatherExposed ? 14 : 8) : weatherExposed ? 3 : 2,
      typhoon ? "Typhoon season: Signal 8 and Black Rain days become far more likely" : "Dry season: a signal day is unlikely but still costs a day's pay",
    );
  }

  const devices = (a.devices ?? []).filter((d) => d !== UNKNOWN);
  const deviceWeight =
    (devices.length ? 0 : 3) +
    (devices.includes("phone") ? 5 : 0) +
    (devices.includes("laptop") ? 3 : 0) +
    (devices.includes("tablet") ? 1 : 0) +
    (devices.includes("camera") ? 1.5 : 0) +
    (devices.includes("wearable") ? 0.5 : 0) +
    (has(a, "phoneForWork", "yes") ? 2 : 0) +
    (now.some((p) => p.kind === "newDevice") ? 2 : 0);
  add(
    "device",
    deviceWeight,
    now.some((p) => p.kind === "newDevice") ? "A new device arrives this month" : has(a, "phoneForWork", "yes") ? "Your phone is your work tool" : "Your devices are costly to repair",
  );

  const road: Record<string, [number, number]> = { scooter: [6, 7], bicycle: [5, 6], car: [3, 3], mtr: [1, 1], bus: [1, 1], walk: [1, 1] };
  const commute = (a.commute ?? []).filter((c) => c in road);
  const roadWeight = Math.max(1, ...commute.map((c) => road[c][typhoon ? 1 : 0]));
  const sports = (a.activities ?? []).filter((x) => ["hiking", "ballSports", "cycling"].includes(x)).length;
  add(
    "accident",
    roadWeight + Math.min(2, sports),
    typhoon && roadWeight > 3 ? "Wet roads raise accident risk on two wheels" : sports ? "Active hobbies and daily time on the road" : "Daily time on the road",
  );

  if (tripNow) {
    add("travel", 5, "Trip booked this month");
    add("flightDelay", 3, "A flight to catch this month");
  } else if (has(a, "travel", "often", "sometimes")) {
    const often = has(a, "travel", "often");
    add("travel", often ? 2 : 1, often ? "You travel often" : "You travel now and then");
    add("flightDelay", often ? 2 : 1, often ? "Frequent flights" : "Occasional flights");
  }

  const events = coverableEvents(ctx);
  if (events.length) {
    const ticket = Math.max(...events.map((e) => e.ticketHKD ?? DEFAULT_TICKET_HKD));
    const fixedHKD = Math.ceil(ticket / leverageOf("event", ctx.season) / STEP_HKD) * STEP_HKD;
    add("event", 4, `${events[0].title} is coming up and already paid for`, fixedHKD);
  }

  if (has(a, "home", "helper")) add("helper", 9, "Employees' compensation for your helper is required by law");
  if (has(a, "commute", "bicycle")) add("bicycle", 6, "Bikes parked in public are a common theft target");
  if (has(a, "commute", "mtr") && !tripNow) {
    const lines = (a.mtrLines ?? []).filter((l) => l !== UNKNOWN);
    add("mtrDisruption", 2.5, lines.length ? `You rely on the ${lines.join(" and ")} line${lines.length > 1 ? "s" : ""}` : "A major MTR delay can make you late for work");
  }

  const scamExposed = has(a, "payments", "online", "transfers") || has(a, "scamContact", "yes");
  add("scam", scamExposed ? 3.5 : 2, scamExposed ? "You pay and shop online, where most scams happen" : "Phone scams and e-wallet fraud are on the rise in Hong Kong");

  const moving = now.some((p) => p.kind === "moving");
  if (has(a, "home", "renting", "own") || moving) {
    add("contents", (has(a, "home", "renting") ? 3.5 : has(a, "home", "own") ? 2.5 : 2) + (moving ? 2 : 0), moving ? "Moving home this month" : "Your belongings at home");
  }

  if (has(a, "pets", "dog", "cat", "other")) add("pet", has(a, "petAge", "senior") ? 7 : 6, "Vet bills add up fast");
  if (has(a, "job", "rider", "freelancer", "shift")) add("hospitalCash", 2.5, "No paid sick leave if you're in hospital");
  if (has(a, "clinicVisits", "often", "sometimes")) {
    const often = has(a, "clinicVisits", "often");
    add("outpatient", often ? 5 : 2.5, often ? "You see a doctor most months" : "Occasional doctor visits");
  }

  for (const cover of profile.requested ?? []) {
    const existing = factors.find((f) => f.cover === cover);
    if (existing) existing.weight = Math.max(existing.weight, 5);
    else add(cover, 5, "You asked for this");
  }

  return factors.sort((x, y) => y.weight - x.weight);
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
