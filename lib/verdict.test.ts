import { describe, expect, it } from "vitest";
import type { Decision } from "openai/resources/decisions";
import { verdict } from "./verdict";

const t = { puzzle: 0.8, complete: 0.8 };

function decision(puzzle: number, complete: number): Decision {
  return {
    model: "gpt-6-luna",
    answers: [
      { type: "predicate", name: "is_jigsaw_puzzle", probability: puzzle },
      { type: "predicate", name: "is_complete", probability: complete },
    ],
    usage: {
      input_tokens: 1,
      input_tokens_details: { cache_write_tokens: 0, cached_tokens: 0 },
      output_tokens: 0,
      output_tokens_details: { reasoning_tokens: 0 },
      total_tokens: 1,
    },
  };
}

describe("verdict", () => {
  it("verified when both pass", () => {
    expect(verdict(decision(0.95, 0.9).answers, t)).toEqual({
      status: "verified",
      is_puzzle_prob: 0.95,
      is_complete_prob: 0.9,
    });
  });

  it("verified at exactly the thresholds", () => {
    expect(verdict(decision(0.8, 0.8).answers, t).status).toBe("verified");
  });

  it("not_puzzle just below the puzzle threshold", () => {
    expect(verdict(decision(0.79, 0.99).answers, t).status).toBe("not_puzzle");
  });

  it("incomplete just below the complete threshold", () => {
    expect(verdict(decision(0.8, 0.79).answers, t).status).toBe("incomplete");
  });

  it("uses the thresholds passed in", () => {
    expect(verdict(decision(0.6, 0.6).answers, { puzzle: 0.5, complete: 0.5 }).status).toBe("verified");
  });

  it("error on a refusal", () => {
    const d = decision(0.9, 0.9);
    d.answers[1] = { type: "refusal", name: "is_complete" };
    expect(verdict(d.answers, t)).toEqual({ status: "error", is_puzzle_prob: 0.9, is_complete_prob: null });
  });

  it("error on a missing answer", () => {
    const d = decision(0.9, 0.9);
    d.answers.pop();
    expect(verdict(d.answers, t).status).toBe("error");
  });
});
