import { has, type Answers, type AreaId } from "./profile";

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

/** Rule-based plan suggestion from the areas and answers so far; the user always chooses. */
export function recommendPlan(areas: AreaId[], a: Answers): PlanId {
  const plansAhead = has(a, "plans", "trip", "event") || has(a, "travel", "often");
  if (has(a, "home", "helper")) return plansAhead || areas.length >= 5 ? "max" : "plus";
  if (areas.length >= 6) return "max";
  if (plansAhead || has(a, "pets", "dog", "cat", "other") || areas.length >= 4) return "plus";
  if (has(a, "job", "student") || areas.length <= 1) return "starter";
  return "essential";
}
