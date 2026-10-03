import type { CoverId } from "./covers";
import type { Allocation } from "./optimiser";

export type TaskId =
  | "phoneCase"
  | "batteryScan"
  | "backup"
  | "emergencyKit"
  | "helmet"
  | "luggageLock"
  | "bikeLock"
  | "windowSafety"
  | "scamCheck"
  | "paymentAlerts"
  | "eventTicket";

export interface PreventionTask {
  id: TaskId;
  cover: CoverId;
  title: string;
  detail: string;
  /** "photo" is checked by the vision model; "diagnostic" is read from the device (simulated in the web MVP). */
  verify: "photo" | "diagnostic";
  /** What the vision model must see for the photo to pass. */
  criteria?: string;
  /** Screenshots are the expected input (e.g. a suspicious message), not a sign of a fake photo. */
  screenshot?: boolean;
  /** Simulated device reading shown for diagnostic tasks. */
  reading?: string;
  points: number;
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
  },
  {
    id: "batteryScan",
    cover: "device",
    title: "Battery health scan",
    detail: "Read battery health from the device.",
    verify: "diagnostic",
    reading: "Battery health 91%, no swelling detected.",
    points: 4,
  },
  {
    id: "backup",
    cover: "device",
    title: "Backup confirmed",
    detail: "Confirm a cloud backup in the last 7 days.",
    verify: "diagnostic",
    reading: "Cloud backup found from 2 days ago.",
    points: 3,
  },
  {
    id: "emergencyKit",
    cover: "weatherIncome",
    title: "Typhoon emergency kit",
    detail: "Photo of your torch, power bank and water.",
    verify: "photo",
    criteria: "An emergency or typhoon-prep kit: at least two of torch, power bank, batteries, bottled water, first-aid items.",
    points: 6,
  },
  {
    id: "helmet",
    cover: "accident",
    title: "Helmet check-in",
    detail: "Photo of your helmet before your shift.",
    verify: "photo",
    criteria: "A motorcycle, scooter or bicycle safety helmet in usable condition.",
    points: 5,
  },
  {
    id: "luggageLock",
    cover: "travel",
    title: "Luggage lock & tag",
    detail: "Photo of your locked, tagged suitcase.",
    verify: "photo",
    criteria: "A suitcase or travel bag with a lock or luggage tag visible.",
    points: 4,
  },
  {
    id: "bikeLock",
    cover: "bicycle",
    title: "Bike locked properly",
    detail: "Photo of your bike locked to a fixed stand.",
    verify: "photo",
    criteria: "A bicycle secured with a visible lock (ideally a D-lock or heavy chain) to a fixed object.",
    points: 5,
  },
  {
    id: "windowSafety",
    cover: "helper",
    title: "Safe window cleaning",
    detail: "Photo of window grilles or a long-handled cleaning tool.",
    verify: "photo",
    criteria: "Window grilles, a locked window, or a long-handled window-cleaning tool, showing nobody needs to lean outside.",
    points: 6,
  },
  {
    id: "scamCheck",
    cover: "scam",
    title: "AI scam check",
    detail: "Screenshot a suspicious message or payment request.",
    verify: "photo",
    screenshot: true,
    criteria:
      "A readable screenshot or photo of a message, chat, email, call log or payment request. In the reason, say whether it shows scam warning signs (urgency, odd links, requests for money, codes or passwords) and what to do.",
    points: 5,
  },
  {
    id: "paymentAlerts",
    cover: "scam",
    title: "Payment alerts on",
    detail: "Confirm e-wallet transaction alerts are switched on.",
    verify: "diagnostic",
    reading: "Instant transaction alerts are on for your e-wallet.",
    points: 3,
  },
  {
    id: "eventTicket",
    cover: "event",
    title: "Add your e-ticket",
    detail: "Screenshot your ticket; AI reads the event and date.",
    verify: "photo",
    screenshot: true,
    criteria:
      "A screenshot or photo of a concert, show, match or event e-ticket or booking confirmation with an event name and date. In the reason, state the event name and date you can read.",
    points: 3,
  },
];

export const tasksFor = (allocation: Allocation) => TASKS.filter((t) => (allocation[t.cover] ?? 0) > 0);

export const scoreOf = (base: number, done: TaskId[]) =>
  Math.min(100, base + TASKS.filter((t) => done.includes(t.id)).reduce((s, t) => s + t.points, 0));
