import type { CoverId } from "./covers";
import type { Allocation } from "./optimiser";

export type TaskId = "phoneCase" | "batteryScan" | "backup" | "emergencyKit" | "helmet" | "luggageLock";

export interface PreventionTask {
  id: TaskId;
  cover: CoverId;
  title: string;
  detail: string;
  /** "photo" is checked by the vision model; "diagnostic" is read from the device (simulated in the web MVP). */
  verify: "photo" | "diagnostic";
  /** What the vision model must see for the photo to pass. */
  criteria?: string;
  points: number;
  rewardHKD: number;
}

export const TASKS: PreventionTask[] = [
  {
    id: "phoneCase",
    cover: "device",
    title: "Phone case & screen protector",
    detail: "Snap a photo of your phone in its case.",
    verify: "photo",
    criteria: "A smartphone that is visibly inside a protective case (screen protector a bonus).",
    points: 8,
    rewardHKD: 3,
  },
  {
    id: "batteryScan",
    cover: "device",
    title: "Battery health scan",
    detail: "Read battery health from the device.",
    verify: "diagnostic",
    points: 4,
    rewardHKD: 1,
  },
  {
    id: "backup",
    cover: "device",
    title: "Backup confirmed",
    detail: "Confirm a cloud backup in the last 7 days.",
    verify: "diagnostic",
    points: 3,
    rewardHKD: 1,
  },
  {
    id: "emergencyKit",
    cover: "weatherIncome",
    title: "Typhoon emergency kit",
    detail: "Photo of your torch, power bank and water.",
    verify: "photo",
    criteria: "An emergency or typhoon-prep kit: at least two of torch, power bank, batteries, bottled water, first-aid items.",
    points: 6,
    rewardHKD: 2,
  },
  {
    id: "helmet",
    cover: "accident",
    title: "Helmet check-in",
    detail: "Photo of your helmet before your shift.",
    verify: "photo",
    criteria: "A motorcycle, scooter or bicycle safety helmet in usable condition.",
    points: 5,
    rewardHKD: 2,
  },
  {
    id: "luggageLock",
    cover: "travel",
    title: "Luggage lock & tag",
    detail: "Photo of your locked, tagged suitcase.",
    verify: "photo",
    criteria: "A suitcase or travel bag with a lock or luggage tag visible.",
    points: 4,
    rewardHKD: 2,
  },
];

export const tasksFor = (allocation: Allocation) => TASKS.filter((t) => (allocation[t.cover] ?? 0) > 0);

/** Score effect is capped so pricing stays sustainable. */
export const MAX_DISCOUNT = 0.2;

export const scoreOf = (base: number, done: TaskId[]) =>
  Math.min(100, base + TASKS.filter((t) => done.includes(t.id)).reduce((s, t) => s + t.points, 0));

/** Rewards earned this cycle, capped at 20% of budget. Never raises the price above base. */
export const rewardOf = (budget: number, done: TaskId[]) =>
  Math.min(
    budget * MAX_DISCOUNT,
    TASKS.filter((t) => done.includes(t.id)).reduce((s, t) => s + t.rewardHKD, 0),
  );

/** "More cover" mode: rewards buy extra cover on the cover each task protects. */
export const bonusOf = (budget: number, done: TaskId[]): Allocation => {
  let left = rewardOf(budget, done);
  const bonus: Allocation = {};
  for (const t of TASKS.filter((t) => done.includes(t.id))) {
    const add = Math.min(left, t.rewardHKD);
    bonus[t.cover] = (bonus[t.cover] ?? 0) + add;
    left -= add;
  }
  return bonus;
};
