import { describe, expect, it } from "vitest";
import { addDays, cycleStart, formatRange, seasonOf } from "./calendar";
import { preCheck } from "./claims";
import { contextFor, coverLocks, coverableEvents, describeChange } from "./context";
import { withinHours } from "./hko";
import type { UserPlan } from "./userPlans";

const concert = (start: string): UserPlan => ({ id: "c", kind: "event", title: "Concert", start, ticketHKD: 1000 });

describe("calendar and context", () => {
  it("runs cycles month after month with seasons", () => {
    expect(cycleStart(0)).toBe("2027-04-01");
    expect(cycleStart(9)).toBe("2028-01-01");
    expect([0, 1, 6, 7].map(seasonOf)).toEqual(["dry", "typhoon", "typhoon", "dry"]);
    expect(formatRange("2027-05-12", "2027-05-18")).toBe("12–18 May");
  });

  it("describes what changes next month", () => {
    const plans = [{ id: "t", kind: "trip" as const, title: "Tokyo trip", start: "2027-05-12", end: "2027-05-18" }];
    expect(describeChange(contextFor(0, plans), contextFor(1, plans))).toBe("Typhoon season starts in May · Tokyo trip, 12–18 May");
    expect(describeChange(contextFor(2, []), contextFor(3, []))).toBe("No big changes in July");
  });

  it("only offers new event cover with 14 days' notice, but keeps cover already held", () => {
    const soon = concert(addDays(cycleStart(1), 10));
    expect(coverableEvents(contextFor(1, [soon]))).toHaveLength(0);
    expect(coverableEvents(contextFor(1, [soon], ["event"]))).toHaveLength(1);
    expect(coverLocks(contextFor(1, [soon]), false).event).toMatch(/14 days/);
  });

  it("locks weather cover while a cyclone signal is in force", () => {
    expect(coverLocks(contextFor(0, []), true).weatherIncome).toBeDefined();
    expect(coverLocks(contextFor(0, []), false).weatherIncome).toBeUndefined();
  });

  it("handles working hours that cross midnight", () => {
    expect(withinHours("2027-05-10T15:30:00Z", [22, 6])).toBe(true); // 23:30 HKT
    expect(withinHours("2027-05-10T05:00:00Z", [22, 6])).toBe(false); // 13:00 HKT
  });
});

describe("claim checks", () => {
  const base = { cover: "device" as const, held: true, coverStart: "2027-01-01", incidentDate: "2027-04-08", today: "2027-04-10", amountHKD: 800, limitHKD: 2400, previous: [] };

  it("blocks claims on covers not held, before cover started, or in the future", () => {
    expect(preCheck({ ...base, held: false }).block).toBeDefined();
    expect(preCheck({ ...base, incidentDate: "2026-12-30" }).block).toBeDefined();
    expect(preCheck({ ...base, incidentDate: "2027-04-11" }).block).toBeDefined();
  });

  it("sends waiting-period and duplicate claims to a person", () => {
    expect(preCheck({ ...base, coverStart: "2027-04-01" }).refer).toMatch(/waiting period/);
    expect(preCheck({ ...base, previous: [{ cover: "device", incidentDate: "2027-04-08" }] }).refer).toMatch(/duplicate/);
  });

  it("caps claims above the limit", () => {
    expect(preCheck({ ...base, amountHKD: 5000 }).capped).toBe(2400);
  });
});
