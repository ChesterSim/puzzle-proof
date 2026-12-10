import type { VerificationStatus } from "@/lib/database.types";

type Answer = { type: string; name: string | null; probability?: number };
export type Thresholds = { puzzle: number; complete: number };
export type Verdict = {
  status: Exclude<VerificationStatus, "pending">;
  is_puzzle_prob: number | null;
  is_complete_prob: number | null;
};

export function verdict(answers: Answer[], thresholds: Thresholds): Verdict {
  const prob = (name: string) => {
    const a = answers.find((x) => x.name === name);
    return a?.type === "predicate" && typeof a.probability === "number" ? a.probability : null;
  };
  const is_puzzle_prob = prob("is_jigsaw_puzzle");
  const is_complete_prob = prob("is_complete");
  const probs = { is_puzzle_prob, is_complete_prob };

  if (is_puzzle_prob === null || is_complete_prob === null || answers.some((a) => a.type === "refusal")) {
    return { status: "error", ...probs };
  }
  if (is_puzzle_prob < thresholds.puzzle) return { status: "not_puzzle", ...probs };
  if (is_complete_prob < thresholds.complete) return { status: "incomplete", ...probs };
  return { status: "verified", ...probs };
}
