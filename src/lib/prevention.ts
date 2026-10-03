import type { CoverId } from "./covers";
import type { Allocation } from "./optimiser";
import type { RewardId } from "./rewards";

/*
 * Prevention is generated per context: unique event or risk → controllable causes →
 * a verifiable action → a relevant reward → verification → updated protection and rewards.
 * TASKS below are worked examples for the demo, not a fixed checklist; the AI also
 * generates actions for the user's upcoming plans (see the "prevent" AI task).
 */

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
  /** A TaskId for the worked examples, or a generated id for AI-written actions. */
  id: string;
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
  /** Partner perk offered as a reward for this action. */
  perk: RewardId;
  generated?: boolean;
  /** Proposed by the user and judged verifiable by the AI. */
  proposed?: boolean;
}

export const TASKS: (PreventionTask & { id: TaskId })[] = [
  {
    id: "phoneCase",
    cover: "device",
    title: "Phone case & screen protector",
    detail: "Snap a photo of your phone in its case.",
    verify: "photo",
    criteria: "A smartphone that is visibly inside a protective case (screen protector a bonus).",
    points: 8,
    perk: "screenProtector",
  },
  {
    id: "batteryScan",
    cover: "device",
    title: "Battery health scan",
    detail: "Read battery health from the device.",
    verify: "diagnostic",
    reading: "Battery health 91%, no swelling detected.",
    points: 4,
    perk: "screenProtector",
  },
  {
    id: "backup",
    cover: "device",
    title: "Backup confirmed",
    detail: "Confirm a cloud backup in the last 7 days.",
    verify: "diagnostic",
    reading: "Cloud backup found from 2 days ago.",
    points: 3,
    perk: "data5gb",
  },
  {
    id: "emergencyKit",
    cover: "weatherIncome",
    title: "Typhoon emergency kit",
    detail: "Photo of your torch, power bank and water.",
    verify: "photo",
    criteria: "An emergency or typhoon-prep kit: at least two of torch, power bank, batteries, bottled water, first-aid items.",
    points: 6,
    perk: "rideCredit",
  },
  {
    id: "helmet",
    cover: "accident",
    title: "Helmet check-in",
    detail: "Photo of your helmet before your shift.",
    verify: "photo",
    criteria: "A motorcycle, scooter or bicycle safety helmet in usable condition.",
    points: 5,
    perk: "helmet",
  },
  {
    id: "luggageLock",
    cover: "travel",
    title: "Luggage lock & tag",
    detail: "Photo of your locked, tagged suitcase.",
    verify: "photo",
    criteria: "A suitcase or travel bag with a lock or luggage tag visible.",
    points: 4,
    perk: "hotelUpgrade",
  },
  {
    id: "bikeLock",
    cover: "bicycle",
    title: "Bike locked properly",
    detail: "Photo of your bike locked to a fixed stand.",
    verify: "photo",
    criteria: "A bicycle secured with a visible lock (ideally a D-lock or heavy chain) to a fixed object.",
    points: 5,
    perk: "rideCredit",
  },
  {
    id: "windowSafety",
    cover: "helper",
    title: "Safe window cleaning",
    detail: "Photo of window grilles or a long-handled cleaning tool.",
    verify: "photo",
    criteria: "Window grilles, a locked window, or a long-handled window-cleaning tool, showing nobody needs to lean outside.",
    points: 6,
    perk: "groceries",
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
    perk: "data5gb",
  },
  {
    id: "paymentAlerts",
    cover: "scam",
    title: "Payment alerts on",
    detail: "Confirm e-wallet transaction alerts are switched on.",
    verify: "diagnostic",
    reading: "Instant transaction alerts are on for your e-wallet.",
    points: 3,
    perk: "data5gb",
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
    perk: "tourMerch",
  },
];

export const tasksFor = (allocation: Allocation) => TASKS.filter((t) => (allocation[t.cover] ?? 0) > 0);

/** Points for AI-generated actions, which have no hand-set value. */
export const GENERATED_POINTS = 5;

/** Partner perk offered for a generated action, by the cover it protects. */
export const PERK_BY_COVER: Record<CoverId, RewardId> = {
  weatherIncome: "rideCredit",
  device: "screenProtector",
  accident: "helmet",
  travel: "hotelUpgrade",
  flightDelay: "loungePass",
  bicycle: "rideCredit",
  helper: "groceries",
  mtrDisruption: "rideCredit",
  scam: "data5gb",
  event: "tourMerch",
  contents: "cleaning",
  pet: "vetCheck",
  hospitalCash: "pharmacy",
  outpatient: "pharmacy",
};

/** The Protection Score reflects verified behaviour, whatever reward the user picked. */
export const scoreOf = (base: number, verified: { points: number }[]) =>
  Math.min(100, base + verified.reduce((s, v) => s + v.points, 0));

/** Offline prevention ideas per cover, distinct from the worked examples; the live AI writes its own. */
export const COVER_IDEAS: Record<CoverId, { title: string; detail: string; criteria: string; screenshot?: boolean }> = {
  weatherIncome: { title: "Scooter parked under cover", detail: "Photo of your scooter parked somewhere sheltered.", criteria: "A scooter or motorbike parked under a roof or cover, out of the open." },
  device: { title: "Cloud backup switched on", detail: "Screenshot of your backup settings.", criteria: "A phone or computer settings screen showing automatic cloud backup turned on.", screenshot: true },
  accident: { title: "Emergency contact saved", detail: "Screenshot of your phone's emergency contact or medical ID.", criteria: "A phone screen showing an emergency contact or medical ID set up.", screenshot: true },
  travel: { title: "Hotel and embassy details saved", detail: "Screenshot of your trip's addresses saved offline.", criteria: "A screenshot of a note or app with a hotel address or embassy contact for a trip.", screenshot: true },
  flightDelay: { title: "Flight alerts on", detail: "Screenshot of flight status notifications switched on.", criteria: "An airline or flight app screen showing status alerts or notifications enabled.", screenshot: true },
  bicycle: { title: "Bike in a monitored rack", detail: "Photo of your bike in a rack with CCTV or a guard.", criteria: "A bicycle locked in a bike rack, ideally with a CCTV sign or attendant visible." },
  helper: { title: "First-aid kit at home", detail: "Photo of a stocked first-aid kit.", criteria: "An open first-aid kit with bandages or basic medical supplies." },
  mtrDisruption: { title: "Backup route saved", detail: "Screenshot of another way to work that avoids your usual line.", criteria: "A journey planner or map showing a route between two places in Hong Kong.", screenshot: true },
  scam: { title: "Bank SMS alerts on", detail: "Screenshot of your bank's transaction alert settings.", criteria: "A banking app or settings screen showing transaction alerts enabled.", screenshot: true },
  event: { title: "Show-day route saved", detail: "Screenshot of your route to the venue.", criteria: "A map or itinerary to a concert or event venue with a date or time.", screenshot: true },
  contents: { title: "Smoke alarm working", detail: "Photo of the smoke alarm at home with its light on.", criteria: "A ceiling or wall smoke alarm, ideally with its test light visible." },
  pet: { title: "Pet ID tag on", detail: "Photo of your pet wearing an ID tag.", criteria: "A pet wearing a collar with a visible ID tag." },
  hospitalCash: { title: "Medical ID on your phone", detail: "Screenshot of your phone's medical ID.", criteria: "A phone screen showing a medical ID or health information set up.", screenshot: true },
  outpatient: { title: "Annual check-up booked", detail: "Screenshot of a booked health check-up.", criteria: "A booking confirmation for a medical or health check-up with a date.", screenshot: true },
};
