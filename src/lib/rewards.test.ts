import { describe, expect, it } from "vitest";
import { earnedIn, MONTHLY_POINTS_CAP, totalEarned, voucherCode } from "./rewards";
import { pointsOf } from "./store";

describe("prevention rewards", () => {
  const all = (cycle: number) =>
    (["phoneCase", "batteryScan", "backup", "emergencyKit", "helmet", "luggageLock"] as const).map((taskId) => ({ taskId, cycle }));

  it("caps points earned in a month", () => {
    expect(earnedIn(all(0), 0)).toBe(MONTHLY_POINTS_CAP);
    expect(earnedIn([{ taskId: "phoneCase", cycle: 0 }], 0)).toBe(8);
  });

  it("applies the cap per month, not overall", () => {
    expect(totalEarned([...all(0), ...all(1)])).toBe(MONTHLY_POINTS_CAP * 2);
  });

  it("subtracts redeemed rewards from the balance", () => {
    const verified = [{ taskId: "phoneCase" as const, cycle: 0 }];
    const redemptions = [{ rewardId: "cash5" as const }];
    // Peter starts with 12 points: 12 + 8 - 10
    expect(pointsOf({ personaId: "peter", verified, redemptions })).toBe(10);
  });

  it("generates readable voucher codes", () => {
    expect(voucherCode()).toMatch(/^FC-[A-Z2-9]{3}-[A-Z2-9]{3}$/);
  });
});
