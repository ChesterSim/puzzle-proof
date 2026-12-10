import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowCounterClockwiseIcon, CameraIcon } from "@phosphor-icons/react/ssr";
import { createClient } from "@/lib/supabase/server";
import { PhotoFrame, TopBar, VerdictHeader, bottom, card, page, primary, secondary } from "../../ui";
import { verdicts } from "../verdict-label";
import RetryButton from "./retry-button";

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: row } = await supabase.from("verifications").select("*").eq("id", id).maybeSingle();
  if (!row) notFound();

  const { data: signed } = await supabase.storage.from("puzzle-photos").createSignedUrl(row.photo_path, 600);
  const tone = verdicts[row.status].tone;
  const checked = row.status !== "error" && row.status !== "pending";

  const retake = (style: string) => (
    <Link href="/capture" className={style}>
      <CameraIcon weight="bold" size={20} />
      Retake photo
    </Link>
  );
  const myPuzzles = <Link href="/puzzles" className={secondary}>My puzzles</Link>;

  return (
    <main className={page}>
      <TopBar href="/" kind="close" title="Result" />
      {signed?.signedUrl && <PhotoFrame src={signed.signedUrl} alt="Your puzzle photo" className="mx-auto mb-6 w-44" />}
      <VerdictHeader status={row.status} />

      {checked && (
        <section className={`${card} mt-6 flex flex-col gap-4`}>
          <h2 className="text-sm font-semibold text-stone-600">Confidence</h2>
          <Confidence label="Jigsaw puzzle" prob={row.is_puzzle_prob} tone={tone} />
          <Confidence label="Complete" prob={row.is_complete_prob} tone={tone} />
        </section>
      )}

      <div className={bottom}>
        {row.status === "verified" && (
          <>
            <Link href="/capture" className={primary}>
              <CameraIcon weight="bold" size={20} />
              Verify another
            </Link>
            {myPuzzles}
          </>
        )}
        {(row.status === "incomplete" || row.status === "not_puzzle") && (
          <>
            {retake(primary)}
            {myPuzzles}
          </>
        )}
        {!checked && (
          <>
            <RetryButton id={row.id} icon={<ArrowCounterClockwiseIcon weight="bold" size={20} />} />
            {retake(secondary)}
          </>
        )}
      </div>
    </main>
  );
}

function Confidence({ label, prob, tone }: { label: string; prob: number | null; tone: { text: string; bar: string } }) {
  if (prob == null) {
    return (
      <div className="flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="text-stone-600">Not checked</span>
      </div>
    );
  }
  const pct = Math.round(prob * 100);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-sm">{label}</span>
        <span className={`font-mono font-semibold tabular-nums ${tone.text}`}>{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-stone-100">
        <div className={`h-1.5 origin-left rounded-full motion-safe:animate-grow ${tone.bar}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
