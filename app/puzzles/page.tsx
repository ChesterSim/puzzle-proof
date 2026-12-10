import Link from "next/link";
import { CameraIcon } from "@phosphor-icons/react/ssr";
import { HistoryRow, TopBar, page, primary } from "../ui";
import { listPuzzles } from "./list";

export default async function PuzzlesPage() {
  const list = await listPuzzles();
  const verify = (
    <Link href="/capture" className={primary}>
      <CameraIcon weight="bold" size={20} />
      Verify a puzzle
    </Link>
  );

  return (
    <main className={`${page} pb-0`}>
      <TopBar href="/" kind="back" title="My puzzles" />
      {list.length === 0 ? (
        <>
          <div className="flex flex-1 flex-col items-center justify-center gap-1.5 text-center">
            <h2 className="text-xl font-semibold tracking-tight">No puzzles yet</h2>
            <p className="text-stone-600">Your verified puzzles show up here.</p>
          </div>
          <div className="pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{verify}</div>
        </>
      ) : (
        <>
          <p className="mb-4 text-sm text-stone-600">
            {list.length} {list.length === 1 ? "submission" : "submissions"}, newest first
          </p>
          <ul className="flex flex-col gap-2.5">
            {list.map(({ row, url }) => (
              <li key={row.id}><HistoryRow row={row} url={url} /></li>
            ))}
          </ul>
          <div className="sticky bottom-0 mt-auto bg-stone-50 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{verify}</div>
        </>
      )}
    </main>
  );
}
