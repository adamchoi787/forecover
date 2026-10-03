import { describe, expect, it } from "vitest";
import { coverFor } from "./covers";
import { simulatedTrigger, TRIGGERS } from "./triggers";

describe("parametric triggers", () => {
  it("pays a quarter of the ticket cover when an event is cancelled", () => {
    const rule = TRIGGERS[simulatedTrigger("eventCancelled", "").kind];
    expect(rule.cover).toBe("event");
    expect(Math.round(coverFor("event", 20, "dry") * rule.share)).toBe(250);
  });

  it("only checks working hours for weather and commute triggers", () => {
    expect(TRIGGERS.eventCancelled.inHours).toBe(false);
    expect(TRIGGERS.signal8.inHours && TRIGGERS.mtr.inHours).toBe(true);
  });
});
