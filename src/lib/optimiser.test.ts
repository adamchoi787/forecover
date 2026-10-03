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

  it("moves Mary's budget towards travel once a trip is booked", () => {
    expect(suggest(mary.profile, mary.current).allocation).toEqual({ device: 80, travel: 20, flightDelay: 20 });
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
