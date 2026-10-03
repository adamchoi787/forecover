import type { CoverId } from "./covers";
import type { AreaId } from "./profile";

/**
 * Reward engine. A verified prevention action earns one reward, chosen by the user with an
 * AI recommendation:
 *   - insurance reward: extra cover next month on the cover the action protects;
 *   - partner reward: a perk, often from a partner's spare, low-marginal-cost capacity;
 *   - points: saved for cash coupons and vouchers later.
 * Loyalty rewards add points for no-claim months and membership milestones.
 * All values are illustrative and to be validated with partners in a pilot.
 */

export type RewardChoice = "cover" | "perk" | "points";

export type RewardId =
  | "cash5"
  | "cash20"
  | "screenProtector"
  | "phoneHealth"
  | "cloudStorage"
  | "coffee"
  | "mealCredit"
  | "groceries"
  | "helmet"
  | "firstAid"
  | "pharmacy"
  | "data5gb"
  | "hotelUpgrade"
  | "loungePass"
  | "rideCredit"
  | "tourMerch"
  | "presale"
  | "cinema"
  | "vetCheck"
  | "cleaning";

export type RewardCategory = "cash" | "food" | "travel" | "tech" | "events" | "safety" | "home";

export const CATEGORIES: { id: RewardCategory; label: string }[] = [
  { id: "cash", label: "Cash" },
  { id: "food", label: "Food" },
  { id: "travel", label: "Travel" },
  { id: "tech", label: "Tech" },
  { id: "events", label: "Events" },
  { id: "safety", label: "Safety & health" },
  { id: "home", label: "Home & pets" },
];

export interface Reward {
  id: RewardId;
  title: string;
  partner: string;
  kind: "cash" | "voucher" | "perk";
  category: RewardCategory;
  valueHKD: number;
  points: number;
  detail: string;
  /** Spare partner capacity behind the perk, when it costs the partner little to give. */
  capacity?: string;
}

/** Fictional partners for the prototype; an illustrative catalogue, not a fixed list. */
export const REWARDS: Reward[] = [
  { id: "cash5", title: "HK$5 cash coupon", partner: "Wallet top-up", kind: "cash", category: "cash", valueHKD: 5, points: 10, detail: "Credited to your wallet instantly." },
  { id: "cash20", title: "HK$20 cash coupon", partner: "Wallet top-up", kind: "cash", category: "cash", valueHKD: 20, points: 35, detail: "Credited to your wallet instantly." },
  { id: "phoneHealth", title: "Free phone health check", partner: "FixIt Phone Care", kind: "perk", category: "tech", valueHKD: 60, points: 10, detail: "Battery, screen and port check.", capacity: "Idle repair-desk slots" },
  { id: "data5gb", title: "5GB bonus mobile data", partner: "HKLink Mobile", kind: "perk", category: "tech", valueHKD: 40, points: 12, detail: "Added to your plan this month.", capacity: "Unused network capacity" },
  { id: "screenProtector", title: "Free screen protector", partner: "FixIt Phone Care", kind: "voucher", category: "tech", valueHKD: 80, points: 15, detail: "Fitted free at any FixIt branch. Prevention that pays twice." },
  { id: "cloudStorage", title: "3 months of 200GB cloud storage", partner: "CloudBox", kind: "perk", category: "tech", valueHKD: 60, points: 20, detail: "Keeps your photos backed up.", capacity: "Unused storage capacity" },
  { id: "rideCredit", title: "HK$15 ride credit", partner: "CityRide", kind: "perk", category: "travel", valueHKD: 15, points: 15, detail: "For a taxi or ride-hail trip.", capacity: "Off-peak driver supply" },
  { id: "coffee", title: "HK$20 coffee voucher", partner: "Brew & Co.", kind: "voucher", category: "food", valueHKD: 20, points: 20, detail: "Any drink, any branch." },
  { id: "firstAid", title: "Compact first-aid kit", partner: "SafeRide", kind: "voucher", category: "safety", valueHKD: 60, points: 20, detail: "Fits under a scooter seat or in a backpack." },
  { id: "presale", title: "Presale access for your next concert", partner: "StageLine Tickets", kind: "perk", category: "events", valueHKD: 50, points: 20, detail: "Book before general sale.", capacity: "Early ticket allocation" },
  { id: "mealCredit", title: "HK$30 food delivery credit", partner: "DashGo Eats", kind: "voucher", category: "food", valueHKD: 30, points: 25, detail: "On orders over HK$80." },
  { id: "tourMerch", title: "Limited-edition tour merch", partner: "StageLine Tickets", kind: "perk", category: "events", valueHKD: 150, points: 25, detail: "Collect at the venue's fast lane.", capacity: "Event merchandise allocation" },
  { id: "pharmacy", title: "HK$30 pharmacy voucher", partner: "WellPoint Pharmacy", kind: "voucher", category: "safety", valueHKD: 30, points: 25, detail: "Medicines and first-aid supplies." },
  { id: "cinema", title: "Weekday movie ticket", partner: "Harbour Cinemas", kind: "perk", category: "events", valueHKD: 90, points: 30, detail: "Any weekday screening.", capacity: "Empty weekday seats" },
  { id: "loungePass", title: "Airport lounge pass", partner: "SkyRest Lounges", kind: "perk", category: "travel", valueHKD: 300, points: 30, detail: "One visit before your flight.", capacity: "Off-peak lounge seats" },
  { id: "vetCheck", title: "Free vet check-up", partner: "PawCare Clinics", kind: "perk", category: "home", valueHKD: 250, points: 30, detail: "Includes a dental check.", capacity: "Quiet weekday appointments" },
  { id: "groceries", title: "HK$30 grocery voucher", partner: "Corner Mart", kind: "voucher", category: "food", valueHKD: 30, points: 35, detail: "Min. spend HK$100." },
  { id: "hotelUpgrade", title: "Hotel room upgrade", partner: "Harbour Stays", kind: "perk", category: "travel", valueHKD: 400, points: 40, detail: "Subject to availability on arrival.", capacity: "Unsold higher-tier rooms" },
  { id: "cleaning", title: "2-hour home cleaning", partner: "TidyHome", kind: "perk", category: "home", valueHKD: 300, points: 45, detail: "Weekday mornings.", capacity: "Off-peak cleaner hours" },
  { id: "helmet", title: "HK$100 off a certified helmet", partner: "SafeRide", kind: "voucher", category: "safety", valueHKD: 100, points: 60, detail: "Safety-certified helmets only." },
];

const AREA_CATEGORIES: Record<AreaId, RewardCategory[]> = {
  work: ["cash", "food"],
  devices: ["tech"],
  health: ["safety"],
  travel: ["travel"],
  events: ["events"],
  home: ["home", "food"],
  money: ["cash"],
  commute: ["travel", "safety"],
  pets: ["home"],
};

/** Rewards ordered by fit with the user's areas and plans, then by cost. */
export function rewardsFor(areas: AreaId[], planKinds: string[]) {
  const wanted = new Set(areas.flatMap((a) => AREA_CATEGORIES[a]));
  if (planKinds.includes("trip")) wanted.add("travel");
  if (planKinds.includes("event")) wanted.add("events");
  if (planKinds.includes("newDevice")) wanted.add("tech");
  return [...REWARDS].sort((x, y) => Number(wanted.has(y.category)) - Number(wanted.has(x.category)) || x.points - y.points);
}

export const fitsUser = (r: Reward, areas: AreaId[]) => areas.some((a) => AREA_CATEGORIES[a].includes(r.category));

export const rewardById = (id: RewardId) => REWARDS.find((r) => r.id === id)!;

/** Points earned from prevention per billing cycle are capped so reward cost stays below the claims avoided. */
export const MONTHLY_POINTS_CAP = 25;

/** Extra premium-equivalent cover granted next month for one verified action. */
export const BONUS_COVER_HKD = 5;

/** Loyalty rewards (no-claim and milestone), separate from the prevention cap. */
export const LOYALTY = {
  noClaimMonthPoints: 10,
  milestones: [
    { months: 3, title: "3 months with Forecover", reward: "Free month of scam cover" },
    { months: 6, title: "6 months, no claims", reward: "Hotel room upgrade" },
    { months: 12, title: "One year member", reward: "One month free" },
  ],
};

interface Earned {
  cycle: number;
  points: number;
  reward?: RewardChoice;
}

/** Points banked from prevention in a cycle: only actions where the user chose points, capped. */
export const earnedIn = (verified: Earned[], cycle: number) =>
  Math.min(
    MONTHLY_POINTS_CAP,
    verified.filter((v) => v.cycle === cycle && v.reward === "points").reduce((s, v) => s + v.points, 0),
  );

export const totalEarned = (verified: Earned[]) => [...new Set(verified.map((v) => v.cycle))].reduce((s, c) => s + earnedIn(verified, c), 0);

/** Extra cover earned this cycle, applied next cycle. */
export const bonusFrom = (verified: (Earned & { cover: CoverId })[], cycle: number) =>
  verified
    .filter((v) => v.cycle === cycle && v.reward === "cover")
    .reduce<Partial<Record<CoverId, number>>>((b, v) => ({ ...b, [v.cover]: (b[v.cover] ?? 0) + BONUS_COVER_HKD }), {});

/** Short, human-readable voucher code. */
export const voucherCode = () =>
  `FC-${Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("").replace(/(.{3})/, "$1-")}`;
