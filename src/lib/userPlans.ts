import { addDays, cycleStart } from "./calendar";
import type { CoverId } from "./covers";
import type { Answers } from "./profile";
import type { RewardId } from "./rewards";

/** A known plan the user has told Forecover about. Plans drive rebalancing, prevention and rewards. */
export type PlanKind = "trip" | "event" | "newDevice" | "moving" | "other";

export interface UserPlan {
  id: string;
  kind: PlanKind;
  title: string;
  /** yyyy-mm-dd */
  start: string;
  end?: string;
  note?: string;
  /** Ticket price for events; sets the event cover. */
  ticketHKD?: number;
  /** For "other" plans: the closest cover the AI matched, if any. */
  cover?: CoverId;
  cancelled?: boolean;
}

interface SavedAction {
  cover: CoverId;
  title: string;
  detail: string;
  criteria: string;
  screenshot?: boolean;
}

interface Kind {
  label: string;
  covers: CoverId[];
  protect: string;
  prevent: string;
  perk: RewardId;
  /** Prevention action used when the live AI is unavailable. */
  action: SavedAction;
}

export const PLAN_KINDS: Record<PlanKind, Kind> = {
  trip: {
    label: "Trip abroad",
    covers: ["travel", "flightDelay"],
    protect: "Medical care abroad and your time if flights run late",
    prevent: "Luggage locked and tagged, documents backed up",
    perk: "hotelUpgrade",
    action: {
      cover: "travel",
      title: "Luggage locked and tagged",
      detail: "Photo of your suitcase with a lock and luggage tag.",
      criteria: "A suitcase or travel bag with a lock or luggage tag visible.",
    },
  },
  event: {
    label: "Concert, show or match",
    covers: ["event"],
    protect: "Your ticket, and costs the organiser won't refund",
    prevent: "E-ticket saved, show-day route planned",
    perk: "tourMerch",
    action: {
      cover: "event",
      title: "Concert-day plan saved",
      detail: "Screenshot your venue directions or travel plan for show day.",
      criteria: "A screenshot of a map, route or itinerary to a concert venue or event, showing a date or time.",
      screenshot: true,
    },
  },
  newDevice: {
    label: "New phone or laptop",
    covers: ["device"],
    protect: "Your new device from day one",
    prevent: "Case and screen protector fitted",
    perk: "screenProtector",
    action: {
      cover: "device",
      title: "New device protected on day one",
      detail: "Photo of your new device with its case on.",
      criteria: "A phone, tablet or laptop inside a protective case or sleeve.",
    },
  },
  moving: {
    label: "Moving home",
    covers: ["contents"],
    protect: "Your belongings in transit and in the new place",
    prevent: "Fragile items packed and labelled",
    perk: "groceries",
    action: {
      cover: "contents",
      title: "Fragile items packed safely",
      detail: "Photo of packed boxes labelled fragile.",
      criteria: "Packed moving boxes, with at least one clearly labelled fragile or with protective wrapping visible.",
    },
  },
  other: {
    label: "Something else",
    covers: [],
    protect: "Whatever matters about this plan",
    prevent: "Ask Forecover for prevention ideas",
    perk: "coffee",
    action: {
      cover: "scam",
      title: "Payment alerts on before your plan",
      detail: "Screenshot showing transaction alerts are switched on.",
      criteria: "A screenshot of banking or e-wallet settings showing transaction alerts or notifications enabled.",
      screenshot: true,
    },
  },
};

export const TICKET_HKD: Record<string, number> = { low: 400, mid: 1000, high: 2000 };

export const newPlanId = () => `plan-${Math.random().toString(36).slice(2, 9)}`;

/** Plans implied by questionnaire answers, with placeholder dates the user can edit later. */
export function plansFromAnswers(a: Answers, cycle: number): UserPlan[] {
  const month = (n: number, day: number) => addDays(cycleStart(cycle + n), day - 1);
  const chosen = a.plans ?? [];
  const plans: UserPlan[] = [];
  if (chosen.includes("trip")) plans.push({ id: newPlanId(), kind: "trip", title: "Trip abroad", start: month(1, 10), end: month(1, 15), note: "Dates to confirm" });
  if (chosen.includes("event"))
    plans.push({ id: newPlanId(), kind: "event", title: "Concert or show", start: month(2, 15), ticketHKD: TICKET_HKD[(a.ticketValue ?? [])[0]] ?? 1000, note: "Date to confirm" });
  if (chosen.includes("newDevice")) plans.push({ id: newPlanId(), kind: "newDevice", title: "New phone or laptop", start: month(1, 1), note: "Month to confirm" });
  if (chosen.includes("moving")) plans.push({ id: newPlanId(), kind: "moving", title: "Moving home", start: month(2, 1), note: "Date to confirm" });
  return plans;
}

/** Plans that are neither cancelled nor finished before the given date. */
export const activePlans = (plans: UserPlan[], from: string) => plans.filter((p) => !p.cancelled && (p.end ?? p.start) >= from);

/** The user's plans after onboarding: known dated plans of the kinds they chose, plus placeholders for the rest. */
export function plansForAnswers(known: UserPlan[], a: Answers, cycle: number): UserPlan[] {
  const kinds = a.plans ?? [];
  const kept = known.filter((p) => kinds.includes(p.kind));
  return [...kept, ...plansFromAnswers(a, cycle).filter((p) => !kept.some((k) => k.kind === p.kind))];
}
