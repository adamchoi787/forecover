import { TASKS, type TaskId } from "./prevention";

/**
 * Prevention rewards: verified tasks earn Forecover Points, which users redeem for
 * cash coupons and partner vouchers. Partner vouchers are co-funded by merchants
 * (customer acquisition for them), so a point costs Forecover less than its face value.
 */

export type RewardId = "cash5" | "screenProtector" | "coffee" | "groceries" | "helmet";

export interface Reward {
  id: RewardId;
  title: string;
  partner: string;
  kind: "cash" | "voucher";
  valueHKD: number;
  points: number;
  detail: string;
}

/** Fictional partner merchants for the prototype. */
export const REWARDS: Reward[] = [
  { id: "cash5", title: "HK$5 cash coupon", partner: "Wallet top-up", kind: "cash", valueHKD: 5, points: 10, detail: "Credited to your wallet instantly." },
  { id: "screenProtector", title: "Free screen protector", partner: "FixIt Phone Care", kind: "voucher", valueHKD: 80, points: 15, detail: "Fitted free at any FixIt branch. Prevention that pays twice." },
  { id: "coffee", title: "HK$20 coffee voucher", partner: "Brew & Co.", kind: "voucher", valueHKD: 20, points: 20, detail: "Any drink, any branch." },
  { id: "groceries", title: "HK$30 grocery voucher", partner: "Corner Mart", kind: "voucher", valueHKD: 30, points: 35, detail: "Min. spend HK$100." },
  { id: "helmet", title: "HK$100 off a certified helmet", partner: "SafeRide", kind: "voucher", valueHKD: 100, points: 60, detail: "Safety-certified helmets only." },
];

/** Points earned per billing cycle are capped so reward cost stays below the claims prevention avoids. */
export const MONTHLY_POINTS_CAP = 25;

const pointsFor = (ids: TaskId[]) => TASKS.filter((t) => ids.includes(t.id)).reduce((s, t) => s + t.points, 0);

export const earnedIn = (verified: { taskId: TaskId; cycle: number }[], cycle: number) =>
  Math.min(MONTHLY_POINTS_CAP, pointsFor(verified.filter((v) => v.cycle === cycle).map((v) => v.taskId)));

export const totalEarned = (verified: { taskId: TaskId; cycle: number }[]) =>
  [...new Set(verified.map((v) => v.cycle))].reduce((s, c) => s + earnedIn(verified, c), 0);

export const rewardById = (id: RewardId) => REWARDS.find((r) => r.id === id)!;

/** Short, human-readable voucher code. */
export const voucherCode = () =>
  `FC-${Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("").replace(/(.{3})/, "$1-")}`;
