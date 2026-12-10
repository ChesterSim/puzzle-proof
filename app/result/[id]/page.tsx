import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { percent, verdicts } from "../verdict-label";
import RetryButton from "./retry-button";

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: row } = await supabase.from("verifications").select("*").eq("id", id).maybeSingle();
  if (!row) notFound();

  const { data: signed } = await supabase.storage.from("puzzle-photos").createSignedUrl(row.photo_path, 600);
  const verdict = verdicts[row.status];

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col gap-4 p-6">
      {signed?.signedUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={signed.signedUrl} alt="Your puzzle photo" className="w-full rounded-lg" />
      )}
      <h1 className={`text-3xl font-bold ${verdict.color}`}>{verdict.label}</h1>
      {verdict.detail && <p className="text-gray-700">{verdict.detail}</p>}
      <ul className="text-lg">
        <li>Jigsaw puzzle: {percent(row.is_puzzle_prob)}</li>
        <li>Complete: {percent(row.is_complete_prob)}</li>
      </ul>
      {(row.status === "error" || row.status === "pending") && <RetryButton id={row.id} />}
      <Link href="/capture" className="rounded-lg bg-black px-4 py-4 text-center text-lg font-semibold text-white">
        Verify another puzzle
      </Link>
      <Link href="/puzzles" className="rounded-lg border border-gray-300 px-4 py-4 text-center text-lg font-semibold">
        My puzzles
      </Link>
    </main>
  );
}
