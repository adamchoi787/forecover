import type { CoverId } from "./covers";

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
  | "screenProtector"
  | "coffee"
  | "groceries"
  | "helmet"
  | "data5gb"
  | "hotelUpgrade"
  | "loungePass"
  | "rideCredit"
  | "tourMerch";

export interface Reward {
  id: RewardId;
  title: string;
  partner: string;
  kind: "cash" | "voucher" | "perk";
  valueHKD: number;
  points: number;
  detail: string;
  /** Spare partner capacity behind the perk, when it costs the partner little to give. */
  capacity?: string;
}

/** Fictional partners for the prototype. */
export const REWARDS: Reward[] = [
  { id: "cash5", title: "HK$5 cash coupon", partner: "Wallet top-up", kind: "cash", valueHKD: 5, points: 10, detail: "Credited to your wallet instantly." },
  { id: "screenProtector", title: "Free screen protector", partner: "FixIt Phone Care", kind: "voucher", valueHKD: 80, points: 15, detail: "Fitted free at any FixIt branch. Prevention that pays twice." },
  { id: "data5gb", title: "5GB bonus mobile data", partner: "HKLink Mobile", kind: "perk", valueHKD: 40, points: 12, detail: "Added to your plan this month.", capacity: "Unused network capacity" },
  { id: "rideCredit", title: "HK$15 ride credit", partner: "CityRide", kind: "perk", valueHKD: 15, points: 15, detail: "For a taxi or ride-hail trip.", capacity: "Off-peak driver supply" },
  { id: "coffee", title: "HK$20 coffee voucher", partner: "Brew & Co.", kind: "voucher", valueHKD: 20, points: 20, detail: "Any drink, any branch." },
  { id: "tourMerch", title: "Limited-edition tour merch", partner: "StageLine Tickets", kind: "perk", valueHKD: 150, points: 25, detail: "Collect at the venue's fast lane.", capacity: "Event merchandise allocation" },
  { id: "loungePass", title: "Airport lounge pass", partner: "SkyRest Lounges", kind: "perk", valueHKD: 300, points: 30, detail: "One visit before your flight.", capacity: "Off-peak lounge seats" },
  { id: "groceries", title: "HK$30 grocery voucher", partner: "Corner Mart", kind: "voucher", valueHKD: 30, points: 35, detail: "Min. spend HK$100." },
  { id: "hotelUpgrade", title: "Hotel room upgrade", partner: "Harbour Stays", kind: "perk", valueHKD: 400, points: 40, detail: "Subject to availability on arrival.", capacity: "Unsold higher-tier rooms" },
  { id: "helmet", title: "HK$100 off a certified helmet", partner: "SafeRide", kind: "voucher", valueHKD: 100, points: 60, detail: "Safety-certified helmets only." },
];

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
