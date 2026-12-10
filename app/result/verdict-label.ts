import type { VerificationStatus } from "@/lib/database.types";

type Tone = { badge: string; text: string; bar: string; soft: string };

const tones = {
  emerald: { badge: "bg-emerald-50 text-emerald-700", text: "text-emerald-700", bar: "bg-emerald-600", soft: "bg-emerald-50" },
  amber: { badge: "bg-amber-50 text-amber-700", text: "text-amber-700", bar: "bg-amber-600", soft: "bg-amber-50" },
  rose: { badge: "bg-rose-50 text-rose-700", text: "text-rose-700", bar: "bg-rose-600", soft: "bg-rose-50" },
  stone: { badge: "bg-stone-100 text-stone-700", text: "text-stone-700", bar: "bg-stone-600", soft: "bg-stone-100" },
} satisfies Record<string, Tone>;

const notChecked = {
  badge: "Not checked",
  title: "Couldn't check it",
  message: "The check did not finish. Your photo is saved, so you can try again.",
  tone: tones.stone,
};

export const verdicts: Record<VerificationStatus, { badge: string; title: string; message: string; tone: Tone }> = {
  verified: {
    badge: "Verified",
    title: "Verified complete",
    message: "Every piece is in place. Nice work.",
    tone: tones.emerald,
  },
  incomplete: {
    badge: "Incomplete",
    title: "Incomplete",
    message: "Looks like a piece is missing. Find it, then take a new photo.",
    tone: tones.amber,
  },
  not_puzzle: {
    badge: "Not a puzzle",
    title: "Not a jigsaw puzzle",
    message: "This looks like a printed picture, not puzzle pieces. Try a photo of the assembled puzzle.",
    tone: tones.rose,
  },
  error: notChecked,
  pending: notChecked,
};

