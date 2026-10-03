import { describe, expect, it } from "vitest";
import { bonusFrom, BONUS_COVER_HKD, earnedIn, MONTHLY_POINTS_CAP, totalEarned, voucherCode } from "./rewards";
import { pointsOf } from "./store";

describe("reward engine", () => {
  const banked = (cycle: number) => [8, 4, 3, 6, 5, 4].map((points) => ({ cycle, points, reward: "points" as const }));

  it("caps points banked from prevention in a month", () => {
    expect(earnedIn(banked(0), 0)).toBe(MONTHLY_POINTS_CAP);
    expect(earnedIn([{ cycle: 0, points: 8, reward: "points" }], 0)).toBe(8);
  });

  it("applies the cap per month, not overall", () => {
    expect(totalEarned([...banked(0), ...banked(1)])).toBe(MONTHLY_POINTS_CAP * 2);
  });

  it("only banks points when the user chose points", () => {
    const verified = [
      { cycle: 0, points: 8, reward: "cover" as const, cover: "device" as const },
      { cycle: 0, points: 5, reward: "perk" as const, cover: "event" as const },
      { cycle: 0, points: 4, cover: "scam" as const },
    ];
    expect(earnedIn(verified, 0)).toBe(0);
    expect(bonusFrom(verified, 0)).toEqual({ device: BONUS_COVER_HKD });
  });

  it("adds loyalty points and subtracts only points-paid redemptions", () => {
    // Peter starts with 12 points: 12 + 8 banked + 10 loyalty - 10 spent (perk from an action costs nothing)
    expect(
      pointsOf({
        personaId: "peter",
        verified: [{ cycle: 0, points: 8, reward: "points" }],
        redemptions: [
          { rewardId: "cash5", via: "points" },
          { rewardId: "tourMerch", via: "action" },
        ],
        loyalty: [{ points: 10 }],
      }),
    ).toBe(20);
  });

  it("generates readable voucher codes", () => {
    expect(voucherCode()).toMatch(/^FC-[A-Z2-9]{3}-[A-Z2-9]{3}$/);
  });
});
