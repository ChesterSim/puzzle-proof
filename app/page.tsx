import Link from "next/link";
import { CameraIcon, PuzzlePieceIcon } from "@phosphor-icons/react/ssr";
import { listPuzzles } from "./puzzles/list";
import { HistoryRow, Logo, focus, inverse, page } from "./ui";

export default async function Home() {
  const recent = await listPuzzles(2);

  return (
    <main className={page}>
      <header className="mb-6 flex h-11 items-center justify-between">
        <Logo />
        <form action="/auth/signout" method="post">
          <button className={`rounded-lg text-sm font-semibold text-stone-600 hover:text-stone-900 ${focus}`}>Sign out</button>
        </form>
      </header>

      <section className="relative flex flex-col gap-8 overflow-hidden rounded-3xl bg-stone-900 p-6 text-stone-50 motion-safe:animate-enter">
        <PuzzlePieceIcon aria-hidden weight="fill" size={160} className="pointer-events-none absolute -top-8 -right-8 rotate-12 text-stone-800" />
        <div className="relative flex flex-col gap-2">
          <h1 className="text-3xl leading-[1.1] font-semibold tracking-tight text-balance">Finished a puzzle?</h1>
          <p className="max-w-[26ch] text-pretty text-stone-300">Take one photo and we check that every piece is in place.</p>
        </div>
        <Link href="/capture" className={`${inverse} relative`}>
          <CameraIcon weight="bold" size={20} />
          Verify a puzzle
        </Link>
      </section>

      {recent.length > 0 && (
        <section className="mt-8 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold tracking-tight">Recent</h2>
            <Link href="/puzzles" className={`rounded-lg text-sm font-semibold text-stone-600 hover:text-stone-900 ${focus}`}>See all</Link>
          </div>
          <ul className="flex flex-col gap-2.5">
            {recent.map(({ row, url }) => (
              <li key={row.id}><HistoryRow row={row} url={url} /></li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
