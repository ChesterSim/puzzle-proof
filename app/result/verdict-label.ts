import type { VerificationStatus } from "@/lib/database.types";

export const verdicts: Record<VerificationStatus, { label: string; color: string; detail?: string }> = {
  verified: { label: "Verified complete", color: "text-green-700" },
  incomplete: { label: "Incomplete", color: "text-amber-600", detail: "Some pieces look missing or out of place." },
  not_puzzle: { label: "Not a jigsaw puzzle", color: "text-gray-500", detail: "This photo does not look like a jigsaw puzzle." },
  error: { label: "Something went wrong", color: "text-red-700" },
  pending: { label: "Still checking...", color: "text-gray-700" },
};

export const percent = (p: number | null) => (p == null ? "n/a" : `${Math.round(p * 100)}%`);
