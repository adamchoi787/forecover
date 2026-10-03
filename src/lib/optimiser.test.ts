import { describe, expect, it } from "vitest";
import { allocate, suggest, totalOf } from "./optimiser";
import { PERSONAS } from "./personas";

describe("bundle optimiser", () => {
  const peter = PERSONAS.peter;
  const mary = PERSONAS.mary;

  it("suggests Peter's dry-season split from the plan", () => {
    expect(suggest(peter.profile, peter.current).allocation).toEqual({ device: 35, accident: 30, weatherIncome: 15 });
  });

  it("shifts Peter's budget to weather income for typhoon season", () => {
    expect(suggest(peter.profile, peter.next).allocation).toEqual({ weatherIncome: 40, device: 20, accident: 20 });
  });

  it("swaps Mary's MTR cover for travel cover once a trip is booked", () => {
    expect(suggest(mary.profile, mary.current).allocation).toEqual({ device: 75, mtrDisruption: 25, travel: 20 });
    expect(suggest(mary.profile, mary.next).allocation).toEqual({ device: 60, travel: 40, flightDelay: 20 });
  });

  it("always spends exactly the budget in HK$5 steps with a HK$10 minimum", () => {
    for (let budget = 40; budget <= 200; budget += 10) {
      const { allocation } = suggest(peter.profile, peter.next, budget);
      expect(totalOf(allocation)).toBe(budget);
      for (const v of Object.values(allocation)) {
        expect(v! % 5).toBe(0);
        expect(v).toBeGreaterThanOrEqual(10);
      }
    }
  });

  it("is deterministic", () => {
    const factors = suggest(mary.profile, mary.next).factors;
    expect(allocate(150, factors)).toEqual(allocate(150, factors));
  });
});

describe("new covers", () => {
  const base = PERSONAS.mary.profile;
  const ctx = PERSONAS.mary.current;

  it("always gives statutory helper cover at least its minimum", () => {
    const { allocation } = suggest({ ...base, home: "helper" }, ctx, 80);
    expect(allocation.helper).toBeGreaterThanOrEqual(50);
    expect(totalOf(allocation)).toBe(80);
  });

  it("drops lower-priority covers when a small budget can't meet every minimum", () => {
    const { allocation } = suggest({ ...base, home: "helper" }, ctx, 40);
    expect(totalOf(allocation)).toBe(40);
    expect(allocation.helper).toBeUndefined();
  });

  it("offers bicycle cover to cyclists", () => {
    expect(suggest({ ...base, commute: "bicycle", plans: "none" }, { ...ctx, plans: "none" }).allocation.bicycle).toBeGreaterThan(0);
  });

  it("offers scam cover when nothing else outranks it", () => {
    const student = { ...base, job: "student" as const, devices: "phone" as const, plans: "none" as const, commute: "car" as const };
    expect(suggest(student, { ...ctx, plans: "none" }).allocation.scam).toBeGreaterThan(0);
  });
});
