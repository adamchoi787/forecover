import { describe, expect, it } from "vitest";
import { normalise } from "./ai";
import { DEFAULT_QUESTIONS, matchKeywords, parseBudget } from "./profile";

describe("questionnaire guard rails", () => {
  const input = { channel: "test", month: "April" };

  it("keeps only values the optimiser understands", () => {
    const out = normalise("questionnaire", input, {
      intro: "Hi",
      questions: [
        { key: "job", prompt: "Your work?", options: [{ value: "rider", label: "Rider" }, { value: "pilot", label: "Pilot" }, { value: "student", label: "Student" }] },
      ],
    });
    expect(out.questions[0].options.map((o) => o.value)).toEqual(["rider", "student"]);
  });

  it("falls back per question when the AI's options are unusable", () => {
    const out = normalise("questionnaire", input, {
      intro: "Hi",
      questions: [{ key: "commute", prompt: "How?", options: [{ value: "teleport", label: "Teleport" }] }],
    });
    expect(out.questions).toHaveLength(DEFAULT_QUESTIONS.length);
    expect(out.questions[1]).toEqual(DEFAULT_QUESTIONS[1]);
  });

  it("rejects invalid free-text mappings in favour of the offline match", () => {
    const out = normalise("interpret", { answers: { job: "I deliver for Keeta" } }, { answers: { job: "astronaut" } });
    expect(out.answers).toEqual({ job: "rider" });
  });
});

describe("free-text parsing", () => {
  it("maps common answers offline", () => {
    expect(matchKeywords("commute", "I ride a motorbike")).toBe("scooter");
    expect(matchKeywords("plans", "Flight to Osaka next month")).toBe("tripBooked");
    expect(matchKeywords("job", "something unusual")).toBe("office");
  });

  it("parses and clamps typed budgets", () => {
    expect(parseBudget("about $95")).toBe(100);
    expect(parseBudget("1000")).toBe(200);
    expect(parseBudget("not sure")).toBeNull();
  });
});
