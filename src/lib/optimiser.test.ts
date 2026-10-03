import { describe, expect, it } from "vitest";
import { allocate, suggest, totalOf } from "./optimiser";
import { PERSONAS } from "./personas";

describe("bundle optimiser", () => {
  const kaho = PERSONAS.kaho;
  const mei = PERSONAS.mei;

  it("suggests Ka-ho's dry-season split from the plan", () => {
    expect(suggest(kaho.profile, kaho.current).allocation).toEqual({ device: 35, accident: 30, weatherIncome: 15 });
  });

  it("shifts Ka-ho's budget to weather income for typhoon season", () => {
    expect(suggest(kaho.profile, kaho.next).allocation).toEqual({ weatherIncome: 40, device: 20, accident: 20 });
  });

  it("moves Mei's budget towards travel once a trip is booked", () => {
    expect(suggest(mei.profile, mei.current).allocation).toEqual({ device: 80, travel: 20, flightDelay: 20 });
    expect(suggest(mei.profile, mei.next).allocation).toEqual({ device: 60, travel: 40, flightDelay: 20 });
  });

  it("always spends exactly the budget in HK$5 steps with a HK$10 minimum", () => {
    for (let budget = 40; budget <= 200; budget += 10) {
      const { allocation } = suggest(kaho.profile, kaho.next, budget);
      expect(totalOf(allocation)).toBe(budget);
      for (const v of Object.values(allocation)) {
        expect(v! % 5).toBe(0);
        expect(v).toBeGreaterThanOrEqual(10);
      }
    }
  });

  it("is deterministic", () => {
    const factors = suggest(mei.profile, mei.next).factors;
    expect(allocate(150, factors)).toEqual(allocate(150, factors));
  });
});
