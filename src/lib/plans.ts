import type { Profile } from "./profile";

/**
 * Subscription plans. The price is fixed per plan (insurer-approved rates, never set per
 * person); the AI recommends a plan and splits its price across the covers that fit.
 * Prices sit above the cost floor of their covers at a 50–60% loss ratio (see covers.ts).
 */

export type PlanId = "starter" | "essential" | "plus" | "max";

export interface Plan {
  id: PlanId;
  name: string;
  monthlyHKD: number;
  /** Weekly billing for people paid weekly, e.g. gig riders. Slightly above monthly to cover collection costs. */
  weeklyHKD?: number;
  covers: number;
  audience: string;
  perk?: string;
}

export const PLANS: Record<PlanId, Plan> = {
  starter: { id: "starter", name: "Starter", monthlyHKD: 40, covers: 2, audience: "Students and part-timers" },
  essential: { id: "essential", name: "Essential", monthlyHKD: 70, weeklyHKD: 17, covers: 3, audience: "Gig workers and renters" },
  plus: { id: "plus", name: "Plus", monthlyHKD: 100, covers: 4, audience: "Young professionals and travellers" },
  max: { id: "max", name: "Max", monthlyHKD: 150, covers: 5, audience: "Families and frequent travellers", perk: "Priority claims handling" },
};

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

export const priceOf = (id: PlanId) => PLANS[id].monthlyHKD;

/** Rule-based plan suggestion from the answers so far; the user always chooses. */
export function recommendPlan(p: Partial<Omit<Profile, "plan">>): PlanId {
  const plansAhead = p.plans === "travelOften" || p.plans === "tripBooked" || p.plans === "eventBooked";
  if (p.home === "helper") return plansAhead ? "max" : "plus";
  if (plansAhead) return "plus";
  if (p.job === "student") return "starter";
  return "essential";
}
