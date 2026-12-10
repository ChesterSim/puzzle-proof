import Link from "next/link";
import { CameraIcon } from "@phosphor-icons/react/ssr";
import { listPuzzles } from "./puzzles/list";
import { HistoryRow, Logo, focus, page, primary } from "./ui";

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

      <section className="flex flex-col gap-5 rounded-3xl border border-stone-200 bg-white p-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">Finished a puzzle?</h1>
          <p className="text-stone-600">Take one photo and we check that every piece is in place.</p>
        </div>
        <Link href="/capture" className={primary}>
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
