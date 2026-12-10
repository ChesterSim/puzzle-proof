import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { verdicts } from "../result/verdict-label";

export default async function PuzzlesPage() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("verifications")
    .select("*")
    .order("created_at", { ascending: false });
  const list = rows ?? [];

  const { data: signed } = list.length
    ? await supabase.storage.from("puzzle-photos").createSignedUrls(list.map((r) => r.photo_path), 600)
    : { data: [] };
  const urls = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col gap-4 p-6">
      <Link href="/" className="text-gray-600 underline">Home</Link>
      <h1 className="text-3xl font-bold">My puzzles</h1>
      {list.length === 0 ? (
        <>
          <p className="text-gray-700">You have not verified any puzzles yet.</p>
          <Link href="/capture" className="rounded-lg bg-black px-4 py-4 text-center text-lg font-semibold text-white">
            Verify a puzzle
          </Link>
        </>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((row) => {
            const verdict = verdicts[row.status];
            const url = urls.get(row.photo_path);
            const date = new Date(row.created_at);
            return (
              <li key={row.id}>
                <Link href={`/result/${row.id}`} className="flex items-center gap-3 rounded-lg border border-gray-200 p-2">
                  {url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt="" className="h-16 w-16 rounded object-cover" />
                  ) : (
                    <div className="h-16 w-16 rounded bg-gray-200" />
                  )}
                  <div>
                    <p className={`font-semibold ${verdict.color}`}>{verdict.label}</p>
                    <p className="text-sm text-gray-600">
                      {date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
