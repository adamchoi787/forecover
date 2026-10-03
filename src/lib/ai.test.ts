import { describe, expect, it } from "vitest";
import { fallbacks, normalise } from "./ai";
import { matchKeywords } from "./profile";

describe("AI guard rails", () => {
  it("keeps follow-up questions to the allowed list and the requested number", () => {
    const input = { areas: [], answered: "", candidates: [{ key: "workHours" as const, prompt: "When?" }, { key: "petAge" as const, prompt: "Age?" }], max: 1 };
    const out = normalise("followups", input, { questions: [{ key: "salary", prompt: "Salary?" }, { key: "petAge", prompt: "Pet age?" }, { key: "workHours", prompt: "Hours?" }] });
    expect(out.questions).toEqual([{ key: "petAge", prompt: "Pet age?" }]);
  });

  it("rejects invalid free-text readings in favour of the offline match", () => {
    const out = normalise("interpret", { answers: { job: "I deliver for Keeta" } }, { answers: { job: { value: "astronaut", confidence: 0.9 } } });
    expect(out.answers.job.value).toBe("rider");
  });

  it("says when it can't read a free-text answer instead of guessing", () => {
    expect(fallbacks.interpret({ answers: { job: "airline pilot" } }).answers.job).toEqual({ value: "unknown", confidence: 0 });
  });

  it("only matches needs to real covers, otherwise records unmet demand", () => {
    expect(normalise("match", { text: "x" }, { cover: "spaceship", summary: "" }).cover).toBeNull();
    expect(fallbacks.match({ text: "my cat's vet bills" }).cover).toBe("pet");
    expect(fallbacks.match({ text: "dental braces for my kid" }).cover).toBe("outpatient");
    expect(fallbacks.match({ text: "rental deposit" }).cover).toBeNull();
  });

  it("won't reward a proposed action that protects no current cover", () => {
    const out = normalise("propose", { text: "x", covers: ["device"] }, {
      verifiable: true, cover: "pet", title: "t", detail: "d", criteria: "c", screenshot: false, reason: "",
    });
    expect(out.verifiable).toBe(false);
  });
});

describe("offline free-text matching", () => {
  it("maps common answers", () => {
    expect(matchKeywords("commute", "I ride a motorbike")).toBe("scooter");
    expect(matchKeywords("plans", "Flight to Osaka next month")).toBe("trip");
    expect(matchKeywords("job", "something unusual")).toBeNull();
  });
});

describe("need matching offline", () => {
  it("doesn't mistake a local outing for travel abroad", () => {
    expect(fallbacks.match({ text: "Hiking trip on Lantau with friends" }).cover).toBe("accident");
    expect(fallbacks.match({ text: "Flight to Seoul" }).cover).toBe("travel");
  });
});
