import { describe, expect, it } from "vitest";
import { COVERS, pricingCheck, type CoverId } from "./covers";

describe("cover pricing", () => {
  it.each(Object.keys(COVERS) as CoverId[])("%s is priced at a 40–70% expected loss ratio", (id) => {
    const { lossRatio } = pricingCheck(id);
    expect(lossRatio).toBeGreaterThanOrEqual(0.4);
    expect(lossRatio).toBeLessThanOrEqual(0.7);
  });

  it("prices weather cover by season at the same loss ratio", () => {
    const dry = 0.04 * 15 * 15; // dry frequency × payout at HK$15
    expect(dry / 15).toBeCloseTo(pricingCheck("weatherIncome", "typhoon").lossRatio, 1);
  });
});
