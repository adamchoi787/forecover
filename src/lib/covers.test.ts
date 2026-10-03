import { describe, expect, it } from "vitest";
import { COVERS, pricingCheck, type CoverId } from "./covers";
import { minHKD } from "./optimiser";

const ids = Object.keys(COVERS) as CoverId[];

describe("cover pricing", () => {
  it.each(ids)("%s is priced at a 40–70% expected loss ratio at its typical premium", (id) => {
    const { lossRatio } = pricingCheck(id);
    expect(lossRatio).toBeGreaterThanOrEqual(0.4);
    expect(lossRatio).toBeLessThanOrEqual(0.7);
  });

  it.each(ids)("%s stays viable at its minimum premium", (id) => {
    expect(pricingCheck(id, minHKD(id)).lossRatio).toBeLessThanOrEqual(0.7);
  });

  it("prices weather cover by season at the same loss ratio", () => {
    const dry = pricingCheck("weatherIncome", 15, "dry");
    const dryLossRatio = (0.04 * dry.cover) / 15;
    expect(dryLossRatio).toBeCloseTo(pricingCheck("weatherIncome").lossRatio, 1);
  });
});
